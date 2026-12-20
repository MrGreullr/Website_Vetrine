using App.Application.DTOs.Auth;

namespace App.Application.Interfaces.Auth
{
    public interface IAuthService
    {
        Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request);
        Task<AuthResponseDto> LoginAsync(LoginRequestDto request);
        Task LogoutAsync();
        // Aligned to return string? (the token) to support the developer flow
        Task<string?> ForgotPasswordAsync(string email);
        Task ResetPasswordAsync(ResetPasswordRequestDto request);

        // Two-Factor Authentication (TOTP + Single-Use Recovery Codes)
        Task<TwoFactorSetupResponseDto> SetupTwoFactorAsync(Guid userId);
        Task<TwoFactorEnableResponseDto> EnableTwoFactorAsync(Guid userId, string code);
        Task<TwoFactorRecoveryCodesDto> RegenerateRecoveryCodesAsync(Guid userId, string code);
        Task<bool> DisableTwoFactorAsync(Guid userId, string code);
        Task<AuthResponseDto> LoginTwoFactorAsync(TwoFactorLoginRequestDto request);
        Task<AuthResponseDto> IssueSessionForUserAsync(Guid userId);
    }
}
