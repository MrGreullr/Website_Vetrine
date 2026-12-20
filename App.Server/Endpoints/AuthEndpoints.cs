using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Auditing;
using App.Application.Interfaces.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace App.Server.Endpoints
{
    /// <summary>
    /// Modern Minimal API endpoints for Authentication, Personal Security Profile,
    /// Active Sessions, FIDO2 Hardware Keys, and TOTP Two-Factor Authentication.
    /// </summary>
    public static class AuthEndpoints
    {
        public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
        {
            var group = app.MapGroup("api/auth").WithTags("Authentication");

            // 1. Register
            group.MapPost("register", async ([FromBody] RegisterRequestDto request, IAuthService authService) =>
            {
                var response = await authService.RegisterAsync(request);
                return Results.Ok(response);
            })
            .WithName("RegisterUser")
            .RequireRateLimiting("auth")
            .Produces<AuthResponseDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            // 2. Login
            group.MapPost("login", async ([FromBody] LoginRequestDto request, IAuthService authService, ISecurityAuditService securityAudit) =>
            {
                try
                {
                    var response = await authService.LoginAsync(request);

                    if (response.RequiresTwoFactor)
                    {
                        await securityAudit.LogSecurityEventAsync(
                            eventType: "TwoFactorChallenge",
                            userId: response.UserId,
                            userEmail: request.Email,
                            success: true,
                            details: "Primary credentials verified; awaiting second-factor verification.");
                    }
                    else
                    {
                        await securityAudit.LogLoginAsync(
                            userId: response.UserId,
                            email: request.Email,
                            success: true,
                            failureReason: null
                        );
                    }

                    return Results.Ok(response);
                }
                catch (Exception ex) when (ex is UnauthorizedException || ex is UnauthorizedAccessException)
                {
                    await securityAudit.LogLoginAsync(
                        userId: null,
                        email: request.Email,
                        success: false,
                        failureReason: ex.Message
                    );
                    throw;
                }
            })
            .WithName("LoginUser")
            .RequireRateLimiting("auth")
            .Produces<AuthResponseDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // 3. Logout
            group.MapPost("logout", async (IAuthService authService, ISecurityAuditService securityAudit, ICurrentUserService currentUser) =>
            {
                await authService.LogoutAsync();

                await securityAudit.LogLogoutAsync(
                    userId: currentUser.UserId,
                    email: currentUser.IsAuthenticated ? "Authenticated User" : "Anonymous"
                );

                return Results.Ok(new { message = "Logged out successfully" });
            })
            .RequireAuthorization()
            .WithName("LogoutUser")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // 4. Current User Session Profile
            group.MapGet("me", async (ICurrentUserService currentUser, IUserService userService) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                if (profile == null) return Results.NotFound();

                return Results.Ok(profile);
            })
            .RequireAuthorization()
            .WithName("GetCurrentUser")
            .Produces<CurrentUserDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // 5. Update Current User Profile
            group.MapPut("profile", async (
                [FromBody] UpdateUserProfileDto request,
                ICurrentUserService currentUser,
                IUserService userService) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                await userService.UpdateCurrentUserProfileAsync(currentUser.UserId.Value, request);
                var updatedProfile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                return Results.Ok(updatedProfile);
            })
            .RequireAuthorization()
            .WithName("UpdateCurrentUserProfile")
            .Produces<CurrentUserDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // 6. Change Password
            group.MapPost("change-password", async (
                [FromBody] ChangePasswordRequestDto request,
                ICurrentUserService currentUser,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                await userService.ChangePasswordAsync(currentUser.UserId.Value, request);

                await securityAudit.LogPasswordChangeAsync(
                    userId: currentUser.UserId.Value,
                    email: profile?.Email ?? currentUser.UserId.Value.ToString(),
                    success: true
                );

                return Results.Ok(new { message = "Password updated successfully." });
            })
            .RequireAuthorization()
            .WithName("ChangePassword")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            // 7. Hardware Security Token (FIDO2 / WebAuthn)
            group.MapPost("hardware-token", async (
                [FromBody] HardwareTokenRegistrationDto request,
                ICurrentUserService currentUser,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                await userService.RegisterHardwareTokenAsync(currentUser.UserId.Value, request);
                await securityAudit.LogSecurityEventAsync(
                    "HardwareTokenBound",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true,
                    $"Hardware key registered: {request.TokenName}");
                return Results.Ok(new { message = "Hardware token registered successfully." });
            })
            .RequireAuthorization()
            .WithName("RegisterHardwareToken")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            group.MapPost("hardware-token/unbind", async (
                [FromBody] UnregisterHardwareTokenRequestDto? request,
                ICurrentUserService currentUser,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                await userService.UnregisterHardwareTokenAsync(currentUser.UserId.Value, request?.TwoFactorCode);
                await securityAudit.LogSecurityEventAsync(
                    "HardwareTokenUnbound",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true);
                return Results.Ok(new { message = "Hardware token unbound successfully." });
            })
            .RequireAuthorization()
            .WithName("UnregisterHardwareTokenPost")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            group.MapDelete("hardware-token", async (
                [FromQuery] string? twoFactorCode,
                ICurrentUserService currentUser,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                await userService.UnregisterHardwareTokenAsync(currentUser.UserId.Value, twoFactorCode);
                await securityAudit.LogSecurityEventAsync(
                    "HardwareTokenUnbound",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true);
                return Results.Ok(new { message = "Hardware token unbound successfully." });
            })
            .RequireAuthorization()
            .WithName("UnregisterHardwareToken")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            // 8. Active Sessions
            group.MapGet("sessions", async (
                HttpContext httpContext,
                ICurrentUserService currentUser,
                IUserService userService) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var ip = httpContext.Connection.RemoteIpAddress?.ToString();
                var ua = httpContext.Request.Headers.UserAgent.ToString();
                var sessions = await userService.GetUserSessionsAsync(currentUser.UserId.Value, ip, ua);
                return Results.Ok(sessions);
            })
            .RequireAuthorization()
            .WithName("GetUserSessions")
            .Produces<IReadOnlyList<UserSessionDto>>(StatusCodes.Status200OK);

            group.MapDelete("sessions/{sessionId}", async (
                string sessionId,
                ICurrentUserService currentUser,
                IUserService userService) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                await userService.RevokeSessionAsync(currentUser.UserId.Value, sessionId);
                return Results.Ok(new { message = "Session revoked successfully." });
            })
            .RequireAuthorization()
            .WithName("RevokeSession")
            .Produces(StatusCodes.Status200OK);

            // 9. Forgot Password
            group.MapPost("forgot-password", async ([FromBody] ForgotPasswordRequestDto request, IAuthService authService) =>
            {
                await authService.ForgotPasswordAsync(request.Email);
                return Results.Ok(new { message = "If the email exists, a reset link has been sent." });
            })
            .WithName("ForgotPassword")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK);

            // 10. Reset Password
            group.MapPost("reset-password", async (
                [FromBody] ResetPasswordRequestDto request,
                IAuthService authService,
                ISecurityAuditService securityAudit,
                ICurrentUserService currentUser) =>
            {
                await authService.ResetPasswordAsync(request);

                await securityAudit.LogPasswordChangeAsync(
                    userId: currentUser.UserId ?? Guid.Empty,
                    email: request.Email,
                    success: true
                );

                return Results.Ok(new { message = "Password reset successfully." });
            })
            .WithName("ResetPassword")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            // 11. Two-Factor Authentication (TOTP + Single-Use Recovery Codes)
            group.MapPost("2fa/setup", async (
                ICurrentUserService currentUser,
                IAuthService authService) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var setup = await authService.SetupTwoFactorAsync(currentUser.UserId.Value);
                return Results.Ok(setup);
            })
            .RequireAuthorization()
            .WithName("SetupTwoFactor")
            .Produces<TwoFactorSetupResponseDto>(StatusCodes.Status200OK);

            group.MapPost("2fa/enable", async (
                [FromBody] TwoFactorVerificationDto request,
                ICurrentUserService currentUser,
                IAuthService authService,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                var result = await authService.EnableTwoFactorAsync(currentUser.UserId.Value, request.Code);
                await securityAudit.LogSecurityEventAsync(
                    "TwoFactorEnabled",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true);
                return Results.Ok(result);
            })
            .RequireAuthorization()
            .WithName("EnableTwoFactor")
            .RequireRateLimiting("auth")
            .Produces<TwoFactorEnableResponseDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            group.MapPost("2fa/recovery-codes", async (
                [FromBody] TwoFactorVerificationDto request,
                ICurrentUserService currentUser,
                IAuthService authService,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                var result = await authService.RegenerateRecoveryCodesAsync(currentUser.UserId.Value, request.Code);
                await securityAudit.LogSecurityEventAsync(
                    "TwoFactorRecoveryCodesRegenerated",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true);
                return Results.Ok(result);
            })
            .RequireAuthorization()
            .WithName("RegenerateTwoFactorRecoveryCodes")
            .RequireRateLimiting("auth")
            .Produces<TwoFactorRecoveryCodesDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            group.MapPost("2fa/disable", async (
                [FromBody] TwoFactorVerificationDto request,
                ICurrentUserService currentUser,
                IAuthService authService,
                IUserService userService,
                ISecurityAuditService securityAudit) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                await authService.DisableTwoFactorAsync(currentUser.UserId.Value, request.Code);
                await securityAudit.LogSecurityEventAsync(
                    "TwoFactorDisabled",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true);
                return Results.Ok(new { message = "Two-factor authentication disabled." });
            })
            .RequireAuthorization()
            .WithName("DisableTwoFactor")
            .RequireRateLimiting("auth")
            .Produces(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest);

            group.MapPost("login-2fa", async (
                [FromBody] TwoFactorLoginRequestDto request,
                IAuthService authService,
                ISecurityAuditService securityAudit) =>
            {
                try
                {
                    var response = await authService.LoginTwoFactorAsync(request);

                    await securityAudit.LogLoginAsync(
                        userId: response.UserId,
                        email: request.Email,
                        success: true,
                        failureReason: null
                    );

                    return Results.Ok(response);
                }
                catch (Exception ex) when (ex is UnauthorizedException || ex is UnauthorizedAccessException)
                {
                    await securityAudit.LogLoginAsync(
                        userId: null,
                        email: request.Email,
                        success: false,
                        failureReason: $"2FA verification failed: {ex.Message}"
                    );
                    throw;
                }
            })
            .WithName("LoginTwoFactor")
            .RequireRateLimiting("auth")
            .Produces<AuthResponseDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // 9. Full FIDO2 / W3C WebAuthn Passkey & Hardware Key Endpoints
            static (string Origin, string RpId) ResolveWebAuthnOrigin(HttpContext http)
            {
                var originHeader = http.Request.Headers["Origin"].FirstOrDefault();
                if (!string.IsNullOrWhiteSpace(originHeader) && Uri.TryCreate(originHeader, UriKind.Absolute, out var originUri))
                {
                    return (originHeader.TrimEnd('/'), originUri.Host);
                }
                var fallbackOrigin = $"{http.Request.Scheme}://{http.Request.Host}";
                return (fallbackOrigin, http.Request.Host.Host);
            }

            group.MapGet("webauthn/keys", async (
                ICurrentUserService currentUser,
                IWebAuthnService webAuthnService,
                CancellationToken ct) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var keys = await webAuthnService.GetUserKeysAsync(currentUser.UserId.Value, ct);
                return Results.Ok(keys);
            })
            .RequireAuthorization()
            .WithName("GetWebAuthnKeys")
            .Produces<IReadOnlyList<WebAuthnCredentialSummaryDto>>(StatusCodes.Status200OK);

            group.MapPost("webauthn/register/options", async (
                HttpContext http,
                ICurrentUserService currentUser,
                IWebAuthnService webAuthnService,
                CancellationToken ct) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var (_, rpId) = ResolveWebAuthnOrigin(http);
                var options = await webAuthnService.CreateRegistrationOptionsAsync(currentUser.UserId.Value, rpId, "Enterprise Platform", ct);
                return Results.Ok(options);
            })
            .RequireAuthorization()
            .WithName("WebAuthnRegisterOptions")
            .RequireRateLimiting("auth")
            .Produces<WebAuthnRegisterOptionsDto>(StatusCodes.Status200OK);

            group.MapPost("webauthn/register/complete", async (
                HttpContext http,
                [FromBody] WebAuthnRegisterCompleteDto request,
                ICurrentUserService currentUser,
                IWebAuthnService webAuthnService,
                IUserService userService,
                ISecurityAuditService securityAudit,
                CancellationToken ct) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var (origin, rpId) = ResolveWebAuthnOrigin(http);
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                var created = await webAuthnService.CompleteRegistrationAsync(currentUser.UserId.Value, request, origin, rpId, ct);
                await securityAudit.LogSecurityEventAsync(
                    "HardwareTokenBound",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true,
                    $"WebAuthn key registered: {created.Name}");
                return Results.Ok(created);
            })
            .RequireAuthorization()
            .WithName("WebAuthnRegisterComplete")
            .RequireRateLimiting("auth")
            .Produces<WebAuthnCredentialSummaryDto>(StatusCodes.Status200OK);

            group.MapDelete("webauthn/keys/{keyId:guid}", async (
                Guid keyId,
                [FromQuery] string? twoFactorCode,
                ICurrentUserService currentUser,
                IWebAuthnService webAuthnService,
                IUserService userService,
                ISecurityAuditService securityAudit,
                CancellationToken ct) =>
            {
                if (!currentUser.UserId.HasValue) return Results.Unauthorized();
                var profile = await userService.GetCurrentUserProfileAsync(currentUser.UserId.Value);
                await webAuthnService.DeleteUserKeyAsync(currentUser.UserId.Value, keyId, twoFactorCode, ct);
                await securityAudit.LogSecurityEventAsync(
                    "HardwareTokenUnbound",
                    currentUser.UserId.Value,
                    profile?.Email ?? currentUser.UserId.Value.ToString(),
                    true,
                    $"WebAuthn key removed: {keyId}");
                return Results.Ok(new { message = "Hardware security key removed." });
            })
            .RequireAuthorization()
            .WithName("WebAuthnDeleteKey")
            .RequireRateLimiting("auth");

            group.MapPost("webauthn/login/options", async (
                HttpContext http,
                [FromBody] WebAuthnAssertionOptionsRequest? request,
                IWebAuthnService webAuthnService,
                CancellationToken ct) =>
            {
                var (_, rpId) = ResolveWebAuthnOrigin(http);
                var options = await webAuthnService.CreateAssertionOptionsAsync(request?.Email, rpId, ct);
                return Results.Ok(options);
            })
            .WithName("WebAuthnLoginOptions")
            .RequireRateLimiting("auth")
            .Produces<WebAuthnAssertionOptionsDto>(StatusCodes.Status200OK);

            group.MapPost("webauthn/login/complete", async (
                HttpContext http,
                [FromBody] WebAuthnAssertionCompleteDto request,
                IWebAuthnService webAuthnService,
                ISecurityAuditService securityAudit,
                CancellationToken ct) =>
            {
                var (origin, rpId) = ResolveWebAuthnOrigin(http);
                var response = await webAuthnService.CompletePasskeyLoginAsync(request, origin, rpId, ct);
                await securityAudit.LogLoginAsync(
                    userId: response.UserId,
                    email: response.Email,
                    success: true,
                    failureReason: null);
                await securityAudit.LogSecurityEventAsync(
                    "HardwareTokenLogin",
                    response.UserId,
                    response.Email,
                    true,
                    "Signed in via FIDO2/WebAuthn hardware key");
                return Results.Ok(response);
            })
            .WithName("WebAuthnLoginComplete")
            .RequireRateLimiting("auth")
            .Produces<AuthResponseDto>(StatusCodes.Status200OK);

            group.MapPost("webauthn/2fa/complete", async (
                HttpContext http,
                [FromBody] WebAuthnAssertionCompleteDto request,
                IWebAuthnService webAuthnService,
                ISecurityAuditService securityAudit,
                CancellationToken ct) =>
            {
                var (origin, rpId) = ResolveWebAuthnOrigin(http);
                var response = await webAuthnService.CompleteTwoFactorWithHardwareKeyAsync(request, origin, rpId, ct);
                await securityAudit.LogLoginAsync(
                    userId: response.UserId,
                    email: response.Email,
                    success: true,
                    failureReason: null);
                await securityAudit.LogSecurityEventAsync(
                    "TwoFactorVerified",
                    response.UserId,
                    response.Email,
                    true,
                    "2FA challenge satisfied via FIDO2/WebAuthn hardware key");
                return Results.Ok(response);
            })
            .WithName("WebAuthnTwoFactorComplete")
            .RequireRateLimiting("auth")
            .Produces<AuthResponseDto>(StatusCodes.Status200OK);
        }

        public sealed record WebAuthnAssertionOptionsRequest(string? Email);
    }
}
