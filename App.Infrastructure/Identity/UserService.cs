using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Auditing;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Caching;
using App.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace App.Infrastructure.Identity
{
    public class UserService : IUserService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly ApplicationDbContext _dbContext;
        private readonly ICacheInvalidator _cacheInvalidator;
        private readonly ISecurityAuditService? _securityAuditService;

        public UserService(
            UserManager<ApplicationUser> userManager,
            ApplicationDbContext dbContext,
            ICacheInvalidator cacheInvalidator,
            ISecurityAuditService? securityAuditService = null)
        {
            _userManager = userManager;
            _dbContext = dbContext;
            _cacheInvalidator = cacheInvalidator;
            _securityAuditService = securityAuditService;
        }

        public async Task<IEnumerable<UserDto>> GetAllUsersAsync()
        {
            var users = await _dbContext.Users.AsNoTracking().ToListAsync();

            var userRolesMap = await (
                from ur in _dbContext.UserRoles.AsNoTracking()
                join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id
                select new { ur.UserId, RoleName = r.Name }
            ).ToListAsync();

            var rolesLookup = userRolesMap
                .GroupBy(x => x.UserId)
                .ToDictionary(g => g.Key, g => g.Select(x => x.RoleName!).ToList());

            return users.Select(user => new UserDto(
                user.Id,
                user.Email!,
                user.FirstName,
                user.LastName,
                user.IsActive,
                rolesLookup.TryGetValue(user.Id, out var roles) ? roles : new List<string>(),
                user.LockoutEnd > DateTimeOffset.UtcNow ? user.LockoutEnd : null,
                user.PhoneNumber,
                user.ProfilePictureUrl,
                user.JobTitle,
                user.Department,
                user.Region,
                user.TwoFactorEnabled,
                user.HardwareTokenBound
            )).ToList();
        }

        public async Task<UserDto?> GetUserByIdAsync(Guid userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) return null;

            var roles = await _userManager.GetRolesAsync(user);
            var activeLockout = user.LockoutEnd > DateTimeOffset.UtcNow ? user.LockoutEnd : null;
            return new UserDto(
                user.Id,
                user.Email!,
                user.FirstName,
                user.LastName,
                user.IsActive,
                roles,
                activeLockout,
                user.PhoneNumber,
                user.ProfilePictureUrl,
                user.JobTitle,
                user.Department,
                user.Region,
                user.TwoFactorEnabled,
                user.HardwareTokenBound
            );
        }

        public async Task<UserDto> CreateUserAsync(CreateUserDto request)
        {
            var strategy = _dbContext.Database.CreateExecutionStrategy();

            return await strategy.ExecuteAsync(async () =>
            {
                await using var transaction = await _dbContext.Database.BeginTransactionAsync();
                try
                {
                    var existingUser = await _userManager.FindByEmailAsync(request.Email);
                    if (existingUser != null)
                        throw new ConflictException("User with this email already exists.");

                    var user = new ApplicationUser
                    {
                        Id = Guid.NewGuid(),
                        UserName = request.Email,
                        Email = request.Email,
                        FirstName = request.FirstName,
                        LastName = request.LastName,
                        PhoneNumber = request.PhoneNumber,
                        JobTitle = request.JobTitle,
                        Department = request.Department,
                        Region = request.Region,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };

                    var result = await _userManager.CreateAsync(user, request.Password);
                    if (!result.Succeeded)
                        throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

                    if (request.Roles != null && request.Roles.Any())
                    {
                        var roleResult = await _userManager.AddToRolesAsync(user, request.Roles);
                        if (!roleResult.Succeeded)
                            throw new ValidationException("User created but failed to assign requested roles.");
                    }

                    await transaction.CommitAsync();

                    var assignedRoles = await _userManager.GetRolesAsync(user);
                    var activeLockout = user.LockoutEnd > DateTimeOffset.UtcNow ? user.LockoutEnd : null;
                    return new UserDto(
                        user.Id,
                        user.Email,
                        user.FirstName,
                        user.LastName,
                        user.IsActive,
                        assignedRoles,
                        activeLockout,
                        user.PhoneNumber,
                        user.ProfilePictureUrl,
                        user.JobTitle,
                        user.Department,
                        user.Region,
                        user.TwoFactorEnabled,
                        user.HardwareTokenBound
                    );
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        public async Task UpdateUserAsync(Guid userId, UpdateUserProfileDto request)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            if (!string.Equals(user.Email, request.Email, StringComparison.OrdinalIgnoreCase))
            {
                throw new ValidationException("Email address cannot be changed via standard profile updates. Please use the dedicated secure email change flow.");
            }

            user.FirstName = request.FirstName;
            user.LastName = request.LastName;
            user.PhoneNumber = request.PhoneNumber;
            if (request.ProfilePictureUrl != null)
                user.ProfilePictureUrl = request.ProfilePictureUrl;
            if (request.ProfilePictureMediaAssetId.HasValue)
                user.ProfilePictureMediaAssetId = request.ProfilePictureMediaAssetId;
            user.JobTitle = request.JobTitle;
            user.Department = request.Department;
            user.Region = request.Region;
            user.Bio = request.Bio;

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task<CurrentUserDto?> GetCurrentUserProfileAsync(Guid userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) return null;

            var roles = await _userManager.GetRolesAsync(user);

            var permissions = await (
                from ur in _dbContext.UserRoles.AsNoTracking()
                join rc in _dbContext.RoleClaims.AsNoTracking() on ur.RoleId equals rc.RoleId
                where ur.UserId == userId && rc.ClaimType == "Permission" && rc.ClaimValue != null
                select rc.ClaimValue!
            ).Distinct().ToListAsync();

            return new CurrentUserDto(
                user.Id,
                user.Email ?? string.Empty,
                user.FirstName,
                user.LastName,
                user.PhoneNumber,
                user.ProfilePictureUrl,
                user.ProfilePictureMediaAssetId,
                user.JobTitle,
                user.Department,
                user.Region,
                user.AccountCode ?? $"ACC-{user.Id.ToString()[..8].ToUpperInvariant()}",
                user.Bio,
                user.HardwareTokenBound,
                user.HardwareTokenName,
                user.HardwareTokenBoundAt,
                user.TwoFactorEnabled,
                user.IsActive,
                roles,
                permissions
            );
        }

        public async Task UpdateCurrentUserProfileAsync(Guid userId, UpdateUserProfileDto request)
        {
            await UpdateUserAsync(userId, request);
        }

        public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequestDto request)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            if (user.TwoFactorEnabled)
            {
                if (string.IsNullOrWhiteSpace(request.TwoFactorCode))
                    throw new ValidationException("Two-factor authentication code is required to change password.");

                var cleanCode = request.TwoFactorCode.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();
                var is2faTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                    user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

                if (!is2faTokenValid)
                    throw new ValidationException("Two-factor verification code is invalid or has expired.");
            }

            var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
            if (!result.Succeeded)
                throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task RegisterHardwareTokenAsync(Guid userId, HardwareTokenRegistrationDto request)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            if (user.TwoFactorEnabled)
            {
                if (string.IsNullOrWhiteSpace(request.TwoFactorCode))
                    throw new ValidationException("Two-factor authentication code is required to register a hardware security key.");

                var cleanCode = request.TwoFactorCode.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();
                var is2faTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                    user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

                if (!is2faTokenValid)
                    throw new ValidationException("Two-factor verification code is invalid or has expired.");
            }

            user.HardwareTokenBound = true;
            user.HardwareTokenName = string.IsNullOrWhiteSpace(request.TokenName) ? "FIDO2 Security Key" : request.TokenName.Trim();
            user.HardwareTokenKeyId = request.KeyId ?? Guid.NewGuid().ToString("N");
            user.HardwareTokenBoundAt = DateTime.UtcNow;

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task UnregisterHardwareTokenAsync(Guid userId, string? twoFactorCode = null)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            if (user.TwoFactorEnabled)
            {
                if (string.IsNullOrWhiteSpace(twoFactorCode))
                    throw new ValidationException("Two-factor authentication code is required to unbind your hardware security key.");

                var cleanCode = twoFactorCode.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();
                var is2faTokenValid = await _userManager.VerifyTwoFactorTokenAsync(
                    user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

                if (!is2faTokenValid)
                    throw new ValidationException("Two-factor verification code is invalid or has expired.");
            }

            user.HardwareTokenBound = false;
            user.HardwareTokenName = null;
            user.HardwareTokenKeyId = null;
            user.HardwareTokenBoundAt = null;

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task<IReadOnlyList<UserSessionDto>> GetUserSessionsAsync(Guid userId, string? currentIp = null, string? currentUserAgent = null)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null) return Array.Empty<UserSessionDto>();

            var currentDevice = ParseDeviceFromUserAgent(currentUserAgent);
            var location = !string.IsNullOrWhiteSpace(user.Region) ? user.Region : "Global Network";

            var recentCutoff = DateTimeOffset.UtcNow.AddHours(-24);
            var userAuditLogs = await _dbContext.SecurityAuditLogs.AsNoTracking()
                .Where(l => l.UserId == userId && (l.EventType == "Login" || l.EventType == "Logout"))
                .ToListAsync();

            var recentAuditEntries = userAuditLogs
                .Where(l => l.Timestamp >= recentCutoff)
                .OrderByDescending(l => l.Timestamp)
                .ToList();

            var sessions = new List<UserSessionDto>();

            var connections = recentAuditEntries
                .GroupBy(l => (Ip: l.SourceIp ?? "Remote Session", Ua: l.UserAgent ?? ""))
                .ToList();

            bool hasCurrentConnectionInLogs = false;

            foreach (var conn in connections)
            {
                var latestLogin = conn.FirstOrDefault(l => l.EventType == "Login" && l.Success);
                if (latestLogin == null) continue;

                var latestLogout = conn.FirstOrDefault(l => l.EventType == "Logout");
                if (latestLogout != null && latestLogout.Timestamp >= latestLogin.Timestamp)
                    continue;

                bool isCurrent = (!string.IsNullOrWhiteSpace(currentIp) && conn.Key.Ip == currentIp)
                                 || (string.IsNullOrWhiteSpace(currentIp) && conn.Key.Ip == "127.0.0.1")
                                 || (conn.Key.Ua == currentUserAgent && conn.Key.Ip == currentIp);

                if (isCurrent && !hasCurrentConnectionInLogs)
                {
                    hasCurrentConnectionInLogs = true;
                    sessions.Insert(0, new UserSessionDto(
                        Id: "sess-curr",
                        Device: currentDevice,
                        Location: $"{location} • {(currentIp ?? conn.Key.Ip)}",
                        Current: true,
                        Time: "Active now"
                    ));
                }
                else
                {
                    var dev = ParseDeviceFromUserAgent(conn.Key.Ua);
                    sessions.Add(new UserSessionDto(
                        Id: $"sess-{latestLogin.Id.ToString()[..8]}",
                        Device: dev,
                        Location: $"{location} • {conn.Key.Ip}",
                        Current: false,
                        Time: latestLogin.Timestamp.ToUniversalTime().ToString("yyyy-MM-dd HH:mm 'UTC'")
                    ));
                }
            }

            if (!hasCurrentConnectionInLogs)
            {
                sessions.Insert(0, new UserSessionDto(
                    Id: "sess-curr",
                    Device: currentDevice,
                    Location: $"{location} • {(currentIp ?? "127.0.0.1")}",
                    Current: true,
                    Time: "Active now"
                ));
            }

            return sessions;
        }

        public async Task RevokeSessionAsync(Guid userId, string sessionId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            if (sessionId.StartsWith("sess-") && sessionId.Length > 5)
            {
                var prefix = sessionId[5..];
                var targetLogs = await _dbContext.SecurityAuditLogs.AsNoTracking()
                    .Where(l => l.UserId == userId && l.EventType == "Login")
                    .ToListAsync();

                var matched = targetLogs.FirstOrDefault(l => l.Id.ToString().StartsWith(prefix, StringComparison.OrdinalIgnoreCase));
                if (matched != null && _securityAuditService != null)
                {
                    await _securityAuditService.LogSecurityEventAsync(
                        eventType: "Logout",
                        userId: userId,
                        userEmail: user.Email,
                        success: true,
                        details: "Session revoked by user from another device",
                        sourceIpOverride: matched.SourceIp,
                        userAgentOverride: matched.UserAgent);
                }
            }

            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task<IReadOnlyList<AdminHardwareTokenDto>> GetAllHardwareTokensAsync()
        {
            var usersWithTokens = await _dbContext.Users.AsNoTracking()
                .Where(u => u.HardwareTokenBound)
                .ToListAsync();

            var userRolesMap = await (
                from ur in _dbContext.UserRoles.AsNoTracking()
                join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id
                select new { ur.UserId, RoleName = r.Name }
            ).ToListAsync();

            var rolesLookup = userRolesMap
                .GroupBy(x => x.UserId)
                .ToDictionary(g => g.Key, g => string.Join(", ", g.Select(x => x.RoleName)));

            return usersWithTokens.Select(u => new AdminHardwareTokenDto(
                UserId: u.Id,
                UserName: $"{u.FirstName} {u.LastName}".Trim(),
                UserEmail: u.Email ?? "",
                UserRole: rolesLookup.TryGetValue(u.Id, out var role) ? role : "User",
                TokenName: u.HardwareTokenName ?? "FIDO2 Security Key",
                KeyId: u.HardwareTokenKeyId,
                BoundAt: u.HardwareTokenBoundAt ?? u.CreatedAt
            )).ToList();
        }

        public async Task AdminUnregisterHardwareTokenAsync(Guid targetUserId)
        {
            var user = await _userManager.FindByIdAsync(targetUserId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            user.HardwareTokenBound = false;
            user.HardwareTokenName = null;
            user.HardwareTokenKeyId = null;
            user.HardwareTokenBoundAt = null;

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator.InvalidateUserAuth(targetUserId.ToString());
        }

        public async Task<IReadOnlyList<AdminUserSessionDto>> GetAllActiveSessionsAsync(Guid currentUserId, string? currentIp = null, string? currentUserAgent = null)
        {
            var activeUsers = await _dbContext.Users.AsNoTracking()
                .Where(u => u.IsActive)
                .ToListAsync();

            var userRolesMap = await (
                from ur in _dbContext.UserRoles.AsNoTracking()
                join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id
                select new { ur.UserId, RoleName = r.Name }
            ).ToListAsync();

            var rolesLookup = userRolesMap
                .GroupBy(x => x.UserId)
                .ToDictionary(g => g.Key, g => string.Join(", ", g.Select(x => x.RoleName)));

            var currentDevice = ParseDeviceFromUserAgent(currentUserAgent);

            var recentCutoff = DateTimeOffset.UtcNow.AddHours(-24);
            var allAuditLogs = await _dbContext.SecurityAuditLogs.AsNoTracking()
                .Where(l => (l.EventType == "Login" || l.EventType == "Logout") && l.UserId.HasValue)
                .ToListAsync();

            var recentAuditLogs = allAuditLogs
                .Where(l => l.Timestamp >= recentCutoff)
                .OrderByDescending(l => l.Timestamp)
                .ToList();

            var logsByUser = recentAuditLogs
                .GroupBy(l => l.UserId!.Value)
                .ToDictionary(g => g.Key, g => g.ToList());

            var list = new List<AdminUserSessionDto>();

            foreach (var u in activeUsers)
            {
                var role = rolesLookup.TryGetValue(u.Id, out var r) ? r : "User";
                var location = !string.IsNullOrWhiteSpace(u.Region) ? u.Region : "Global Network";

                if (logsByUser.TryGetValue(u.Id, out var userLogs))
                {
                    var connections = userLogs
                        .GroupBy(l => (Ip: l.SourceIp ?? "Remote Session", Ua: l.UserAgent ?? ""))
                        .ToList();

                    bool userHasCurrentConnection = false;

                    foreach (var conn in connections)
                    {
                        var latestLogin = conn.FirstOrDefault(l => l.EventType == "Login" && l.Success);
                        if (latestLogin == null) continue;

                        var latestLogout = conn.FirstOrDefault(l => l.EventType == "Logout");
                        if (latestLogout != null && latestLogout.Timestamp >= latestLogin.Timestamp)
                            continue;

                        bool isCurrent = u.Id == currentUserId
                            && ((!string.IsNullOrWhiteSpace(currentIp) && conn.Key.Ip == currentIp)
                                || (string.IsNullOrWhiteSpace(currentIp) && conn.Key.Ip == "127.0.0.1"));

                        if (isCurrent && !userHasCurrentConnection)
                        {
                            userHasCurrentConnection = true;
                            list.Insert(0, new AdminUserSessionDto(
                                UserId: u.Id,
                                UserName: $"{u.FirstName} {u.LastName}".Trim(),
                                UserEmail: u.Email ?? "",
                                UserRole: role,
                                Id: "sess-curr",
                                Device: currentDevice,
                                Location: $"{location} • {(currentIp ?? conn.Key.Ip)}",
                                Current: true,
                                Time: "Active now"
                            ));
                        }
                        else
                        {
                            var dev = ParseDeviceFromUserAgent(conn.Key.Ua);
                            list.Add(new AdminUserSessionDto(
                                UserId: u.Id,
                                UserName: $"{u.FirstName} {u.LastName}".Trim(),
                                UserEmail: u.Email ?? "",
                                UserRole: role,
                                Id: $"sess-{latestLogin.Id.ToString()[..8]}",
                                Device: dev,
                                Location: $"{location} • {conn.Key.Ip}",
                                Current: false,
                                Time: latestLogin.Timestamp.ToUniversalTime().ToString("yyyy-MM-dd HH:mm 'UTC'")
                            ));
                        }
                    }

                    if (u.Id == currentUserId && !userHasCurrentConnection)
                    {
                        list.Insert(0, new AdminUserSessionDto(
                            UserId: u.Id,
                            UserName: $"{u.FirstName} {u.LastName}".Trim(),
                            UserEmail: u.Email ?? "",
                            UserRole: role,
                            Id: "sess-curr",
                            Device: currentDevice,
                            Location: $"{location} • {(currentIp ?? "127.0.0.1")}",
                            Current: true,
                            Time: "Active now"
                        ));
                    }
                }
                else if (u.Id == currentUserId)
                {
                    list.Insert(0, new AdminUserSessionDto(
                        UserId: u.Id,
                        UserName: $"{u.FirstName} {u.LastName}".Trim(),
                        UserEmail: u.Email ?? "",
                        UserRole: role,
                        Id: "sess-curr",
                        Device: currentDevice,
                        Location: $"{location} • {(currentIp ?? "127.0.0.1")}",
                        Current: true,
                        Time: "Active now"
                    ));
                }
            }

            return list;
        }

        public async Task AdminRevokeSessionAsync(Guid targetUserId, string sessionId)
        {
            var user = await _userManager.FindByIdAsync(targetUserId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            if (sessionId.StartsWith("sess-") && sessionId.Length > 5)
            {
                var prefix = sessionId[5..];
                var targetLogs = await _dbContext.SecurityAuditLogs.AsNoTracking()
                    .Where(l => l.UserId == targetUserId && l.EventType == "Login")
                    .ToListAsync();

                var matched = targetLogs.FirstOrDefault(l => l.Id.ToString().StartsWith(prefix, StringComparison.OrdinalIgnoreCase));
                if (matched != null && _securityAuditService != null)
                {
                    await _securityAuditService.LogSecurityEventAsync(
                        eventType: "Logout",
                        userId: targetUserId,
                        userEmail: user.Email,
                        success: true,
                        details: "Session terminated by administrator",
                        sourceIpOverride: matched.SourceIp,
                        userAgentOverride: matched.UserAgent);
                }
            }

            await _userManager.UpdateSecurityStampAsync(user);
            _cacheInvalidator.InvalidateUserAuth(targetUserId.ToString());
        }

        private static string ParseDeviceFromUserAgent(string? ua)
        {
            if (string.IsNullOrWhiteSpace(ua)) return "Web Browser Client";
            if (ua.Contains("Edg")) return "Microsoft Edge (Windows/macOS)";
            if (ua.Contains("Chrome")) return "Google Chrome Client";
            if (ua.Contains("Firefox")) return "Mozilla Firefox";
            if (ua.Contains("Safari") && !ua.Contains("Chrome")) return "Apple Safari";
            return "Authenticated Browser Session";
        }

        public async Task DeleteUserAsync(Guid userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            var roles = await _userManager.GetRolesAsync(user);
            if (roles.Contains("Admin"))
            {
                var allAdmins = await _userManager.GetUsersInRoleAsync("Admin");
                if (allAdmins.Count <= 1)
                {
                    throw new ValidationException("Cannot delete the last remaining Admin account. Demote the user first if a replacement Admin exists.");
                }
            }

            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
                throw new ValidationException(string.Join("; ", result.Errors.Select(e => e.Description)));

            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task UpdateUserRolesAsync(Guid userId, UpdateUserRolesDto request)
        {
            var strategy = _dbContext.Database.CreateExecutionStrategy();

            await strategy.ExecuteAsync(async () =>
            {
                await using var transaction = await _dbContext.Database.BeginTransactionAsync();
                try
                {
                    var user = await _userManager.FindByIdAsync(userId.ToString());
                    if (user == null)
                        throw new NotFoundException("User not found.");

                    var currentRoles = await _userManager.GetRolesAsync(user);

                    // SEC-02 Guard: Prevent removing the last active Admin account
                    if (currentRoles.Contains("Admin", StringComparer.OrdinalIgnoreCase) &&
                        !request.Roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase)))
                    {
                        var admins = await _userManager.GetUsersInRoleAsync("Admin");
                        var otherActiveAdmins = admins.Count(a => a.Id != user.Id && a.IsActive);
                        if (otherActiveAdmins == 0)
                        {
                            throw new ValidationException("Cannot revoke the Admin role: at least one active administrator must remain in the system.");
                        }
                    }

                    var removeResult = await _userManager.RemoveFromRolesAsync(user, currentRoles);
                    if (!removeResult.Succeeded)
                        throw new ValidationException("Failed to remove current roles.");

                    var addResult = await _userManager.AddToRolesAsync(user, request.Roles);
                    if (!addResult.Succeeded)
                        throw new ValidationException("Failed to assign new roles.");

                    await transaction.CommitAsync();
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            });

            _cacheInvalidator.InvalidateUserPermissions(userId.ToString());
        }

        public async Task UpdateUserStatusAsync(Guid userId, UpdateUserStatusDto request)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            var roles = await _userManager.GetRolesAsync(user);
            if (roles.Contains("Admin") && !request.IsActive)
            {
                throw new ValidationException("Cannot deactivate an Admin account directly.");
            }

            user.IsActive = request.IsActive;

            await _userManager.UpdateSecurityStampAsync(user);
            await _userManager.UpdateAsync(user);

            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }

        public async Task<IEnumerable<Guid>> GetUserIdsWithPermissionAsync(string permission)
        {
            var userIds = await (
                from rc in _dbContext.RoleClaims.AsNoTracking()
                join ur in _dbContext.UserRoles.AsNoTracking() on rc.RoleId equals ur.RoleId
                where rc.ClaimType == "Permission" && rc.ClaimValue == permission
                select ur.UserId
            ).Distinct().ToListAsync();

            return userIds;
        }

        public async Task SetUserTimeoutAsync(Guid userId, SetUserTimeoutDto request)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                throw new NotFoundException("User not found.");

            await _userManager.SetLockoutEndDateAsync(user, request.LockoutEnd);
            await _userManager.UpdateSecurityStampAsync(user);

            _cacheInvalidator.InvalidateUserAuth(userId.ToString());
        }
    }
}
