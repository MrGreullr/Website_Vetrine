using System;
using System.Collections.Generic;

namespace App.Application.DTOs.Auth
{
    public record CurrentUserDto(
        Guid Id,
        string Email,
        string FirstName,
        string LastName,
        string? PhoneNumber,
        string? ProfilePictureUrl,
        Guid? ProfilePictureMediaAssetId,
        string? JobTitle,
        string? Department,
        string? Region,
        string? AccountCode,
        string? Bio,
        bool HardwareTokenBound,
        string? HardwareTokenName,
        DateTime? HardwareTokenBoundAt,
        bool TwoFactorEnabled,
        bool IsActive,
        IList<string> Roles,
        IList<string> Permissions
    );

    // Trailing optional parameters preserve full backwards-compatibility with existing callers/tests
    public record UserDto(
        Guid Id,
        string Email,
        string FirstName,
        string LastName,
        bool IsActive,
        IList<string> Roles,
        DateTimeOffset? LockoutEnd,
        string? PhoneNumber = null,
        string? ProfilePictureUrl = null,
        string? JobTitle = null,
        string? Department = null,
        string? Region = null,
        bool TwoFactorEnabled = false,
        bool HardwareTokenBound = false
    );

    public record CreateUserDto(
        string Email,
        string FirstName,
        string LastName,
        string Password,
        List<string>? Roles,
        string? JobTitle = null,
        string? Department = null,
        string? Region = null,
        string? PhoneNumber = null
    );

    public record UpdateUserProfileDto(
        string FirstName,
        string LastName,
        string Email,
        string? PhoneNumber = null,
        string? ProfilePictureUrl = null,
        Guid? ProfilePictureMediaAssetId = null,
        string? JobTitle = null,
        string? Department = null,
        string? Region = null,
        string? Bio = null
    );

    public record HardwareTokenRegistrationDto(
        string TokenName,
        string? KeyId = null,
        string? TwoFactorCode = null
    );

    public record UnregisterHardwareTokenRequestDto(
        string? TwoFactorCode = null
    );

    public record UserSessionDto(
        string Id,
        string Device,
        string Location,
        bool Current,
        string Time
    );

    public record ChangePasswordRequestDto(
        string CurrentPassword,
        string NewPassword,
        string? TwoFactorCode = null
    );

    public record UpdateUserRolesDto(IList<string> Roles);
    public record UpdateUserStatusDto(bool IsActive);
    public record SetUserTimeoutDto(DateTimeOffset? LockoutEnd);
    public record RoleDto(Guid Id, string Name, bool IsSystemRole);
    public record CreateRoleDto(string Name);
    public record UpdateRoleDto(string Name);
    public record RolePermissionsDto(Guid RoleId, string RoleName, List<string> Permissions);
    public record UpdateRolePermissionsDto(List<string> Permissions);

    public record AdminHardwareTokenDto(
        Guid UserId,
        string UserName,
        string UserEmail,
        string? UserRole,
        string TokenName,
        string? KeyId,
        DateTime? BoundAt
    );

    public record AdminUserSessionDto(
        Guid UserId,
        string UserName,
        string UserEmail,
        string? UserRole,
        string Id,
        string Device,
        string Location,
        bool Current,
        string Time
    );

    public record TwoFactorSetupResponseDto(
        string SharedKey,
        string AuthenticatorUri,
        string FormattedKey
    );

    public record TwoFactorVerificationDto(
        string Code
    );

    public record TwoFactorEnableResponseDto(
        bool Enabled,
        IReadOnlyList<string> RecoveryCodes
    );

    public record TwoFactorRecoveryCodesDto(
        IReadOnlyList<string> RecoveryCodes
    );

    public record TwoFactorLoginRequestDto(
        string Email,
        string TwoFactorToken,
        string TwoFactorCode,
        bool IsRecoveryCode = false
    );
}
