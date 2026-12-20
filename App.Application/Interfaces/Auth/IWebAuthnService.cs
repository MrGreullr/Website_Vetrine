using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using App.Application.DTOs.Auth;

namespace App.Application.Interfaces.Auth
{
    public interface IWebAuthnService
    {
        Task<IReadOnlyList<WebAuthnCredentialSummaryDto>> GetUserKeysAsync(Guid userId, CancellationToken ct = default);
        Task<WebAuthnRegisterOptionsDto> CreateRegistrationOptionsAsync(Guid userId, string rpId, string rpName, CancellationToken ct = default);
        Task<WebAuthnCredentialSummaryDto> CompleteRegistrationAsync(Guid userId, WebAuthnRegisterCompleteDto request, string expectedOrigin, string expectedRpId, CancellationToken ct = default);
        Task DeleteUserKeyAsync(Guid userId, Guid keyId, string? twoFactorCode = null, CancellationToken ct = default);

        Task<WebAuthnAssertionOptionsDto> CreateAssertionOptionsAsync(string? email, string rpId, CancellationToken ct = default);
        Task<AuthResponseDto> CompletePasskeyLoginAsync(WebAuthnAssertionCompleteDto request, string expectedOrigin, string expectedRpId, CancellationToken ct = default);
        Task<AuthResponseDto> CompleteTwoFactorWithHardwareKeyAsync(WebAuthnAssertionCompleteDto request, string expectedOrigin, string expectedRpId, CancellationToken ct = default);
    }
}
