using App.Application.DTOs.Auth;

namespace App.Application.Interfaces.Auth
{
    public interface IUserService
    {
        Task<IEnumerable<UserDto>> GetAllUsersAsync();
        Task<UserDto?> GetUserByIdAsync(Guid userId);
        Task<UserDto> CreateUserAsync(CreateUserDto request);
        Task UpdateUserAsync(Guid userId, UpdateUserProfileDto request);
        Task DeleteUserAsync(Guid userId);

        Task UpdateUserRolesAsync(Guid userId, UpdateUserRolesDto request);
        Task UpdateUserStatusAsync(Guid userId, UpdateUserStatusDto request);
        Task SetUserTimeoutAsync(Guid userId, SetUserTimeoutDto request);

        // Personal Security & Profile Management
        Task<CurrentUserDto?> GetCurrentUserProfileAsync(Guid userId);
        Task UpdateCurrentUserProfileAsync(Guid userId, UpdateUserProfileDto request);
        Task ChangePasswordAsync(Guid userId, ChangePasswordRequestDto request);
        Task RegisterHardwareTokenAsync(Guid userId, HardwareTokenRegistrationDto request);
        Task UnregisterHardwareTokenAsync(Guid userId, string? twoFactorCode = null);
        Task<IReadOnlyList<UserSessionDto>> GetUserSessionsAsync(Guid userId, string? currentIp = null, string? currentUserAgent = null);
        Task RevokeSessionAsync(Guid userId, string sessionId);

        // Tenant-Wide Admin Session & Security Key Governance
        Task<IReadOnlyList<AdminHardwareTokenDto>> GetAllHardwareTokensAsync();
        Task AdminUnregisterHardwareTokenAsync(Guid targetUserId);
        Task<IReadOnlyList<AdminUserSessionDto>> GetAllActiveSessionsAsync(Guid currentUserId, string? currentIp = null, string? currentUserAgent = null);
        Task AdminRevokeSessionAsync(Guid targetUserId, string sessionId);

        /// <summary>
        /// Returns the ids of all users whose roles carry the given permission claim
        /// Used to fan out notifications to authorized principals without hardcoding role names.
        /// </summary>
        Task<IEnumerable<Guid>> GetUserIdsWithPermissionAsync(string permission);
    }
}
