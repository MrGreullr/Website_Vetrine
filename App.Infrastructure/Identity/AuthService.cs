using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Caching;
using App.Application.Interfaces.Email;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace App.Infrastructure.Identity
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IConfiguration _configuration;
        private readonly IEmailService _emailService;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ApplicationDbContext _dbContext;
        private readonly ICacheInvalidator? _cacheInvalidator;

        public AuthService(
            UserManager<ApplicationUser> userManager,
            RoleManager<ApplicationRole> roleManager,
            IConfiguration configuration,
            IEmailService emailService,
            IHttpContextAccessor httpContextAccessor,
            ApplicationDbContext dbContext,
            ICacheInvalidator? cacheInvalidator = null)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
            _emailService = emailService;
            _httpContextAccessor = httpContextAccessor;
            _dbContext = dbContext;
            _cacheInvalidator = cacheInvalidator;
        }

        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request)
        {
            var user = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = request.Email,
                Email = request.Email,
                FirstName = request.FirstName,
                LastName = request.LastName,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                PreferredLanguage = "en-US"
            };

            var result = await _userManager.CreateAsync(user, request.Password);

            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                throw new ValidationException(errors);
            }

            // Assign the baseline "User" role so every registrant can read notifications and media.
            await _userManager.AddToRoleAsync(user, "User");

            return new AuthResponseDto
            {
                UserId = user.Id,
                Email = user.Email,
                FirstName = user.FirstName,
                LastName = user.LastName,
                IsSuccess = true,
                Roles = new List<string> { "User" },
                Permissions = new List<string>()
            };
        }

        public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new UnauthorizedException("Invalid credentials.");

            if (!user.IsActive)
                throw new UnauthorizedException("Account is disabled.");

            if (user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow)
                throw new UnauthorizedException("Account is temporarily restricted.");

            var isValid = await _userManager.CheckPasswordAsync(user, request.Password);
            if (!isValid)
                throw new UnauthorizedException("Invalid credentials.");

            var isTwoFactor = await _userManager.GetTwoFactorEnabledAsync(user) || user.TwoFactorEnabled;
            if (isTwoFactor)
            {
                var twoFactorToken = await _userManager.GenerateUserTokenAsync(user, TokenOptions.DefaultProvider, "TwoFactorLogin");
                return new AuthResponseDto
                {
                    UserId = user.Id,
                    Email = user.Email!,
                    FirstName = user.FirstName,
                    LastName = user.LastName,
                    IsSuccess = false,
                    RequiresTwoFactor = true,
                    TwoFactorToken = twoFactorToken,
                    Roles = new List<string>(),
                    Permissions = new List<string>()
                };
            }

            bool requiresTwoFactorSetup = false;
            try
            {
                var requireMfaSetting = await _dbContext.SystemSettings
                    .AsNoTracking()
                    .FirstOrDefaultAsync(s => s.Key == "Security.RequireTwoFactor");
                requiresTwoFactorSetup = string.Equals(requireMfaSetting?.Value, "true", StringComparison.OrdinalIgnoreCase);
            }
            catch
            {
                // Ignore if settings table is not initialized in isolated unit tests
            }

            return await CreateAuthResponseAsync(user, requiresTwoFactorSetup);
        }

        private async Task<AuthResponseDto> CreateAuthResponseAsync(ApplicationUser user, bool requiresTwoFactorSetup = false)
        {
            user.LastLogin = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);

            var userRoles = await _userManager.GetRolesAsync(user);
            var userPermissions = new List<string>();

            var authClaims = new List<Claim>
            {
                new Claim(ClaimTypes.Name, user.UserName ?? user.Email ?? string.Empty),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            };

            if (!string.IsNullOrEmpty(user.SecurityStamp))
            {
                authClaims.Add(new Claim("security_stamp", user.SecurityStamp));
            }

            foreach (var userRole in userRoles)
            {
                authClaims.Add(new Claim(ClaimTypes.Role, userRole));

                var role = await _roleManager.FindByNameAsync(userRole);
                if (role != null)
                {
                    var roleClaims = await _roleManager.GetClaimsAsync(role);
                    userPermissions.AddRange(roleClaims.Where(c => c.Type == "Permission").Select(c => c.Value));
                }
            }

            var token = GenerateToken(authClaims);
            var tokenString = new JwtSecurityTokenHandler().WriteToken(token);

            // Write JWT to httpOnly cookie for secure, XSS-resistant storage
            SetJwtCookie(tokenString, token.ValidTo);

            return new AuthResponseDto
            {
                UserId = user.Id,
                Token = tokenString,
                Email = user.Email!,
                FirstName = user.FirstName,
                LastName = user.LastName,
                IsSuccess = true,
                RequiresTwoFactor = false,
                RequiresTwoFactorSetup = requiresTwoFactorSetup,
                Roles = userRoles,
                Permissions = userPermissions.Distinct().ToList()
            };
        }

        private JwtSecurityToken GenerateToken(List<Claim> authClaims)
        {
            var secretKey = _configuration["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt:Secret is required.");

            var authSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:ValidIssuer"] ?? _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:ValidAudience"] ?? _configuration["Jwt:Audience"],
                expires: DateTime.UtcNow.AddHours(3),
                claims: authClaims,
                signingCredentials: new SigningCredentials(authSigningKey, SecurityAlgorithms.HmacSha256)
            );

            return token;
        }

        private void SetJwtCookie(string token, DateTimeOffset expiry)
        {
            var context = _httpContextAccessor.HttpContext;
            if (context == null) return;

            context.Response.Cookies.Append("access_token", token, new CookieOptions
            {
                HttpOnly = true,
                Secure = context.Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Expires = expiry,
                Path = "/"
            });
        }

        private void ClearJwtCookie()
        {
            var context = _httpContextAccessor.HttpContext;
            if (context == null) return;

            context.Response.Cookies.Append("access_token", string.Empty, new CookieOptions
            {
                HttpOnly = true,
                Secure = context.Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Expires = DateTimeOffset.UtcNow.AddDays(-1),
                Path = "/"
            });
        }

        public async Task LogoutAsync()
        {
            var context = _httpContextAccessor.HttpContext;
            if (context == null) return;

            var tokenString = context.Request.Cookies["access_token"]
                ?? context.Request.Headers["Authorization"].FirstOrDefault()?.Split(" ").Last();

            if (!string.IsNullOrEmpty(tokenString))
            {
                var handler = new JwtSecurityTokenHandler();
                if (handler.CanReadToken(tokenString))
                {
                    try
                    {
                        var jwtToken = handler.ReadJwtToken(tokenString);
                        var jti = jwtToken.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Jti)?.Value;
                        var exp = jwtToken.ValidTo;

                        if (!string.IsNullOrEmpty(jti))
                        {
                            _dbContext.JwtBlacklists.Add(new JwtBlacklist
                            {
                                TokenId = jti,
                                ExpiryDate = exp
                            });

                            await _dbContext.SaveChangesAsync();
                        }
                    }
                    catch
                    {
                        // Malformed token — proceed with cookie cleanup only
                    }
                }
            }
            ClearJwtCookie();
        }

        public async Task<string?> ForgotPasswordAsync(string email)
        {
            var user = await _userManager.FindByEmailAsync(email);
            if (user == null) return null;

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var encodedToken = System.Net.WebUtility.UrlEncode(token);

            var configAppUrl = _configuration["AppUrl"];
            var appUrl = string.IsNullOrEmpty(configAppUrl) ? "http://localhost:5173" : configAppUrl;

            var resetLink = $"{appUrl}/reset-password/{encodedToken}?email={System.Net.WebUtility.UrlEncode(user.Email!)}";
            var htmlBody = $@"
            <h2>Password Reset Request</h2>
            <p>Hi {user.FirstName},</p>
            <p>You recently requested to reset your password for your account. Use the token below or the link provided in the application.</p>
            <br/>
            <p><strong>Secure Token:</strong> {token}</p>
            <p><strong>Reset Link:</strong> <a href=""{resetLink}"">{resetLink}</a></p>
            <br/>
            <p>If you did not request a password reset, please ignore this email.</p>";

            await _emailService.SendEmailAsync(user.Email!, "Reset Your Password - Platform", htmlBody);

            return token;
        }

        public async Task ResetPasswordAsync(ResetPasswordRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new ValidationException("Invalid request.");

            var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                throw new ValidationException($"Password reset failed: {errors}");
            }

            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator?.InvalidateUserAuth(user.Id.ToString());
        }

        public async Task<TwoFactorSetupResponseDto> SetupTwoFactorAsync(Guid userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) throw new NotFoundException("User not found.");

            var unformattedKey = await _userManager.GetAuthenticatorKeyAsync(user);
            if (string.IsNullOrEmpty(unformattedKey))
            {
                await _userManager.ResetAuthenticatorKeyAsync(user);
                unformattedKey = await _userManager.GetAuthenticatorKeyAsync(user);
            }

            string issuer = "EnterprisePlatform";
            try
            {
                var brandSetting = await _dbContext.SystemSettings
                    .AsNoTracking()
                    .FirstOrDefaultAsync(s => s.Key == "Company.TradeName" || s.Key == "Company.Name");
                if (!string.IsNullOrWhiteSpace(brandSetting?.Value))
                {
                    issuer = brandSetting.Value.Trim();
                }
            }
            catch
            {
                // Fallback to default agnostic issuer
            }

            var formattedKey = FormatKey(unformattedKey!);
            var email = user.Email ?? "operator@example.com";
            var escapedIssuer = Uri.EscapeDataString(issuer);
            var authenticatorUri = $"otpauth://totp/{escapedIssuer}:{Uri.EscapeDataString(email)}?secret={unformattedKey}&issuer={escapedIssuer}&digits=6";

            return new TwoFactorSetupResponseDto(
                SharedKey: unformattedKey!,
                AuthenticatorUri: authenticatorUri,
                FormattedKey: formattedKey
            );
        }

        public async Task<TwoFactorEnableResponseDto> EnableTwoFactorAsync(Guid userId, string code)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) throw new NotFoundException("User not found.");

            if (string.IsNullOrWhiteSpace(code))
                throw new ValidationException("Verification code is required.");

            var cleanCode = NormalizeVerificationCode(code);
            var is2faTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

            if (!is2faTokenValid)
                throw new ValidationException("Verification code is invalid or has expired.");

            await _userManager.SetTwoFactorEnabledAsync(user, true);
            var recoveryCodes = (await _userManager.GenerateNewTwoFactorRecoveryCodesAsync(user, 8))?.ToList()
                ?? new List<string>();

            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator?.InvalidateUserAuth(user.Id.ToString());

            return new TwoFactorEnableResponseDto(
                Enabled: true,
                RecoveryCodes: recoveryCodes
            );
        }

        public async Task<TwoFactorRecoveryCodesDto> RegenerateRecoveryCodesAsync(Guid userId, string code)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) throw new NotFoundException("User not found.");

            if (!user.TwoFactorEnabled)
                throw new ValidationException("Two-factor authentication must be enabled before generating recovery codes.");

            if (string.IsNullOrWhiteSpace(code))
                throw new ValidationException("Authenticator verification code is required to regenerate recovery codes.");

            var cleanCode = NormalizeVerificationCode(code);
            var is2faTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

            if (!is2faTokenValid)
                throw new ValidationException("Verification code is invalid or has expired.");

            var recoveryCodes = (await _userManager.GenerateNewTwoFactorRecoveryCodesAsync(user, 8))?.ToList()
                ?? new List<string>();

            return new TwoFactorRecoveryCodesDto(RecoveryCodes: recoveryCodes);
        }

        public async Task<bool> DisableTwoFactorAsync(Guid userId, string code)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) throw new NotFoundException("User not found.");

            if (!user.TwoFactorEnabled)
                throw new ValidationException("Two-factor authentication is not currently enabled.");

            if (string.IsNullOrWhiteSpace(code))
                throw new ValidationException("Verification code is required to disable two-factor authentication.");

            var cleanCode = NormalizeVerificationCode(code);
            var is2faTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

            if (!is2faTokenValid)
            {
                var recoveryResult = await _userManager.RedeemTwoFactorRecoveryCodeAsync(user, cleanCode);
                if (!recoveryResult.Succeeded)
                {
                    // Also check hyphenated recovery code format if user included hyphen
                    var rawCode = code.Trim();
                    recoveryResult = await _userManager.RedeemTwoFactorRecoveryCodeAsync(user, rawCode);
                    if (!recoveryResult.Succeeded)
                        throw new ValidationException("Verification code is invalid or has expired.");
                }
            }

            await _userManager.SetTwoFactorEnabledAsync(user, false);
            await _userManager.ResetAuthenticatorKeyAsync(user);
            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator?.InvalidateUserAuth(user.Id.ToString());
            return true;
        }

        public async Task<AuthResponseDto> LoginTwoFactorAsync(TwoFactorLoginRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new UnauthorizedException("Invalid credentials.");

            if (!user.IsActive)
                throw new UnauthorizedException("Account is disabled.");

            if (user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow)
                throw new UnauthorizedException("Account is temporarily restricted.");

            var isTokenValid = await _userManager.VerifyUserTokenAsync(
                user, TokenOptions.DefaultProvider, "TwoFactorLogin", request.TwoFactorToken);

            if (!isTokenValid)
                throw new UnauthorizedException("The 2FA login session has expired. Please log in again.");

            if (string.IsNullOrWhiteSpace(request.TwoFactorCode))
                throw new UnauthorizedException("Authentication code is required.");

            bool isCodeValid = false;
            var rawTrimmed = request.TwoFactorCode.Trim();
            var cleanCode = NormalizeVerificationCode(rawTrimmed);

            if (request.IsRecoveryCode)
            {
                var redeem = await _userManager.RedeemTwoFactorRecoveryCodeAsync(user, rawTrimmed);
                if (!redeem.Succeeded && rawTrimmed != cleanCode)
                {
                    redeem = await _userManager.RedeemTwoFactorRecoveryCodeAsync(user, cleanCode);
                }
                isCodeValid = redeem.Succeeded;
            }
            else
            {
                isCodeValid = await _userManager.VerifyTwoFactorTokenAsync(
                    user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

                // Fallback: allow seamless single-use recovery code entry even if user did not toggle recovery mode
                if (!isCodeValid && rawTrimmed.Length > 6)
                {
                    var redeem = await _userManager.RedeemTwoFactorRecoveryCodeAsync(user, rawTrimmed);
                    if (!redeem.Succeeded && rawTrimmed != cleanCode)
                    {
                        redeem = await _userManager.RedeemTwoFactorRecoveryCodeAsync(user, cleanCode);
                    }
                    isCodeValid = redeem.Succeeded;
                }
            }

            if (!isCodeValid)
                throw new UnauthorizedException("Invalid authentication code. Please check your authenticator application or recovery code.");

            return await CreateAuthResponseAsync(user);
        }

        public async Task<AuthResponseDto> IssueSessionForUserAsync(Guid userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new UnauthorizedException("Invalid credentials.");

            if (!user.IsActive)
                throw new UnauthorizedException("Account is disabled.");

            if (user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow)
                throw new UnauthorizedException("Account is temporarily restricted.");

            return await CreateAuthResponseAsync(user);
        }

        private static string NormalizeVerificationCode(string code)
            => code.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();

        private static string FormatKey(string unformattedKey)
        {
            var result = new StringBuilder();
            int currentPosition = 0;
            while (currentPosition + 4 < unformattedKey.Length)
            {
                result.Append(unformattedKey.AsSpan(currentPosition, 4)).Append(' ');
                currentPosition += 4;
            }
            if (currentPosition < unformattedKey.Length)
            {
                result.Append(unformattedKey.AsSpan(currentPosition));
            }

            return result.ToString().ToUpperInvariant();
        }
    }
}
