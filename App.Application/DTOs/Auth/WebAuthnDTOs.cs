using System;
using System.Collections.Generic;

namespace App.Application.DTOs.Auth
{
    public record WebAuthnCredentialSummaryDto(
        Guid Id,
        string Name,
        string CredentialId,
        string? Transports,
        DateTime CreatedAt,
        DateTime? LastUsedAt
    );

    public record WebAuthnRegisterOptionsDto(
        string Challenge,
        string ChallengeId,
        string RpId,
        string RpName,
        string UserId,
        string UserName,
        string UserDisplayName,
        IReadOnlyList<string> ExcludeCredentialIds
    );

    public record WebAuthnRegisterCompleteDto(
        string ChallengeId,
        string TokenName,
        string CredentialId,
        string ClientDataJson,
        string AttestationObject,
        string? Transports = null,
        string? TwoFactorCode = null
    );

    public record WebAuthnAssertionOptionsDto(
        string Challenge,
        string ChallengeId,
        string RpId,
        IReadOnlyList<string> AllowCredentialIds
    );

    public record WebAuthnAssertionCompleteDto(
        string ChallengeId,
        string CredentialId,
        string ClientDataJson,
        string AuthenticatorData,
        string Signature,
        string? TwoFactorToken = null
    );
}
