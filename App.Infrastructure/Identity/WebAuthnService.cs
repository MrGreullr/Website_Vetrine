using System;
using System.Buffers.Binary;
using System.Collections.Generic;
using System.Formats.Cbor;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using App.Application.DTOs.Auth;
using App.Application.Interfaces.Auth;
using App.Domain.Entities;
using App.Application.Exceptions;
using App.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace App.Infrastructure.Identity
{
    public class WebAuthnService : IWebAuthnService
    {
        private readonly ApplicationDbContext _db;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly IAuthService _authService;
        private readonly IMemoryCache _cache;

        private sealed record CachedChallenge(
            byte[] Challenge,
            Guid? UserId,
            string RpId,
            string Purpose,
            string? Email = null
        );

        public WebAuthnService(
            ApplicationDbContext db,
            UserManager<ApplicationUser> userManager,
            IAuthService authService,
            IMemoryCache cache)
        {
            _db = db;
            _userManager = userManager;
            _authService = authService;
            _cache = cache;
        }

        public async Task<IReadOnlyList<WebAuthnCredentialSummaryDto>> GetUserKeysAsync(Guid userId, CancellationToken ct = default)
        {
            var keys = await _db.UserHardwareKeys
                .AsNoTracking()
                .Where(k => k.UserId == userId)
                .OrderByDescending(k => k.CreatedAt)
                .Select(k => new WebAuthnCredentialSummaryDto(
                    k.Id,
                    k.Name,
                    k.CredentialId,
                    k.Transports,
                    k.CreatedAt,
                    k.LastUsedAt))
                .ToListAsync(ct);

            return keys;
        }

        public async Task<WebAuthnRegisterOptionsDto> CreateRegistrationOptionsAsync(
            Guid userId,
            string rpId,
            string rpName,
            CancellationToken ct = default)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString())
                ?? throw new NotFoundException("User not found.");

            var challenge = RandomNumberGenerator.GetBytes(32);
            var challengeId = Guid.NewGuid().ToString("N");
            _cache.Set(
                ChallengeKey(challengeId),
                new CachedChallenge(challenge, userId, rpId, "register"),
                TimeSpan.FromMinutes(5));

            var existingIds = await _db.UserHardwareKeys
                .AsNoTracking()
                .Where(k => k.UserId == userId)
                .Select(k => k.CredentialId)
                .ToListAsync(ct);

            var displayName = $"{user.FirstName} {user.LastName}".Trim();
            if (string.IsNullOrWhiteSpace(displayName))
                displayName = user.Email ?? user.UserName ?? "Operator";

            return new WebAuthnRegisterOptionsDto(
                Challenge: WebEncoders.Base64UrlEncode(challenge),
                ChallengeId: challengeId,
                RpId: rpId,
                RpName: string.IsNullOrWhiteSpace(rpName) ? "Enterprise Platform" : rpName,
                UserId: WebEncoders.Base64UrlEncode(user.Id.ToByteArray()),
                UserName: user.Email ?? user.UserName ?? user.Id.ToString(),
                UserDisplayName: displayName,
                ExcludeCredentialIds: existingIds
            );
        }

        public async Task<WebAuthnCredentialSummaryDto> CompleteRegistrationAsync(
            Guid userId,
            WebAuthnRegisterCompleteDto request,
            string expectedOrigin,
            string expectedRpId,
            CancellationToken ct = default)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString())
                ?? throw new NotFoundException("User not found.");

            if (user.TwoFactorEnabled)
            {
                if (string.IsNullOrWhiteSpace(request.TwoFactorCode))
                    throw new ValidationException("Two-factor authentication code is required to register a hardware security key.");

                var cleanCode = request.TwoFactorCode.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();
                var is2faValid = await _userManager.VerifyTwoFactorTokenAsync(
                    user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

                if (!is2faValid)
                    throw new ValidationException("Two-factor verification code is invalid or has expired.");
            }

            var cached = ConsumeChallenge(request.ChallengeId, "register");
            if (cached.UserId != userId)
                throw new ValidationException("WebAuthn registration challenge does not belong to the authenticated user.");

            var clientDataBytes = WebEncoders.Base64UrlDecode(request.ClientDataJson);
            ValidateClientData(clientDataBytes, "webauthn.create", cached.Challenge, expectedOrigin);

            var attestationBytes = WebEncoders.Base64UrlDecode(request.AttestationObject);
            var (authData, _, _) = ParseAttestationObject(attestationBytes);
            var parsedAuth = ParseAuthenticatorData(authData, cached.RpId, expectAttestedCredential: true);

            if (parsedAuth.CredentialId == null || parsedAuth.PublicKeyCose == null)
                throw new ValidationException("Attestation object is missing credential public key data.");

            // Validate that the COSE public key can be decoded cleanly (ES256 or RS256)
            EnsureSupportedCoseKey(parsedAuth.PublicKeyCose);

            var credentialIdB64 = WebEncoders.Base64UrlEncode(parsedAuth.CredentialId);
            var duplicate = await _db.UserHardwareKeys.AnyAsync(k => k.CredentialId == credentialIdB64, ct);
            if (duplicate)
                throw new ValidationException("This hardware security key is already registered.");

            var entity = new UserHardwareKey
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Name = string.IsNullOrWhiteSpace(request.TokenName) ? "FIDO2 Security Key" : request.TokenName.Trim(),
                CredentialId = credentialIdB64,
                PublicKeyCose = parsedAuth.PublicKeyCose,
                SignatureCounter = parsedAuth.SignCount,
                Transports = request.Transports,
                CreatedAt = DateTime.UtcNow
            };

            _db.UserHardwareKeys.Add(entity);

            // Keep summary fields on ApplicationUser synchronized for Admin Governance views
            user.HardwareTokenBound = true;
            user.HardwareTokenName = entity.Name;
            user.HardwareTokenKeyId = entity.CredentialId;
            user.HardwareTokenBoundAt = entity.CreatedAt;

            await _db.SaveChangesAsync(ct);
            await _userManager.UpdateAsync(user);

            return new WebAuthnCredentialSummaryDto(
                entity.Id,
                entity.Name,
                entity.CredentialId,
                entity.Transports,
                entity.CreatedAt,
                entity.LastUsedAt);
        }

        public async Task DeleteUserKeyAsync(
            Guid userId,
            Guid keyId,
            string? twoFactorCode = null,
            CancellationToken ct = default)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString())
                ?? throw new NotFoundException("User not found.");

            if (user.TwoFactorEnabled)
            {
                if (string.IsNullOrWhiteSpace(twoFactorCode))
                    throw new ValidationException("Two-factor authentication code is required to remove a hardware security key.");

                var cleanCode = twoFactorCode.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();
                var is2faValid = await _userManager.VerifyTwoFactorTokenAsync(
                    user, _userManager.Options.Tokens.AuthenticatorTokenProvider, cleanCode);

                if (!is2faValid)
                    throw new ValidationException("Two-factor verification code is invalid or has expired.");
            }

            var key = await _db.UserHardwareKeys.FirstOrDefaultAsync(k => k.Id == keyId && k.UserId == userId, ct)
                ?? throw new NotFoundException("Hardware security key not found.");

            _db.UserHardwareKeys.Remove(key);
            await _db.SaveChangesAsync(ct);

            var remaining = await _db.UserHardwareKeys
                .Where(k => k.UserId == userId)
                .OrderByDescending(k => k.CreatedAt)
                .FirstOrDefaultAsync(ct);

            user.HardwareTokenBound = remaining != null;
            user.HardwareTokenName = remaining?.Name;
            user.HardwareTokenKeyId = remaining?.CredentialId;
            user.HardwareTokenBoundAt = remaining?.CreatedAt;
            await _userManager.UpdateAsync(user);
        }

        public async Task<WebAuthnAssertionOptionsDto> CreateAssertionOptionsAsync(
            string? email,
            string rpId,
            CancellationToken ct = default)
        {
            Guid? userId = null;
            IReadOnlyList<string> allowIds = Array.Empty<string>();

            if (!string.IsNullOrWhiteSpace(email))
            {
                var user = await _userManager.FindByEmailAsync(email.Trim());
                if (user != null)
                {
                    userId = user.Id;
                    allowIds = await _db.UserHardwareKeys
                        .AsNoTracking()
                        .Where(k => k.UserId == user.Id)
                        .Select(k => k.CredentialId)
                        .ToListAsync(ct);
                }
            }

            var challenge = RandomNumberGenerator.GetBytes(32);
            var challengeId = Guid.NewGuid().ToString("N");
            _cache.Set(
                ChallengeKey(challengeId),
                new CachedChallenge(challenge, userId, rpId, "assert", email?.Trim()),
                TimeSpan.FromMinutes(5));

            return new WebAuthnAssertionOptionsDto(
                Challenge: WebEncoders.Base64UrlEncode(challenge),
                ChallengeId: challengeId,
                RpId: rpId,
                AllowCredentialIds: allowIds
            );
        }

        public async Task<AuthResponseDto> CompletePasskeyLoginAsync(
            WebAuthnAssertionCompleteDto request,
            string expectedOrigin,
            string expectedRpId,
            CancellationToken ct = default)
        {
            var key = await VerifyAssertionInternalAsync(request, expectedOrigin, expectedRpId, expectedUserId: null, ct);
            return await _authService.IssueSessionForUserAsync(key.UserId);
        }

        public async Task<AuthResponseDto> CompleteTwoFactorWithHardwareKeyAsync(
            WebAuthnAssertionCompleteDto request,
            string expectedOrigin,
            string expectedRpId,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(request.TwoFactorToken))
                throw new UnauthorizedException("Two-factor login session token is required.");

            var cred = await _db.UserHardwareKeys
                .FirstOrDefaultAsync(k => k.CredentialId == request.CredentialId, ct)
                ?? throw new UnauthorizedException("Hardware security key is not recognized.");

            var user = await _userManager.FindByIdAsync(cred.UserId.ToString())
                ?? throw new UnauthorizedException("Invalid credentials.");

            var isTokenValid = await _userManager.VerifyUserTokenAsync(
                user, TokenOptions.DefaultProvider, "TwoFactorLogin", request.TwoFactorToken);

            if (!isTokenValid)
                throw new UnauthorizedException("The 2FA login session has expired. Please log in again.");

            await VerifyAssertionInternalAsync(request, expectedOrigin, expectedRpId, expectedUserId: user.Id, ct);
            return await _authService.IssueSessionForUserAsync(user.Id);
        }

        private async Task<UserHardwareKey> VerifyAssertionInternalAsync(
            WebAuthnAssertionCompleteDto request,
            string expectedOrigin,
            string expectedRpId,
            Guid? expectedUserId,
            CancellationToken ct)
        {
            var cached = ConsumeChallenge(request.ChallengeId, "assert");

            var key = await _db.UserHardwareKeys
                .FirstOrDefaultAsync(k => k.CredentialId == request.CredentialId, ct)
                ?? throw new UnauthorizedException("Hardware security key is not registered.");

            if (expectedUserId.HasValue && key.UserId != expectedUserId.Value)
                throw new UnauthorizedException("Hardware security key does not belong to this account.");

            if (cached.UserId.HasValue && key.UserId != cached.UserId.Value)
                throw new UnauthorizedException("Hardware security key does not match the challenged account.");

            var clientDataBytes = WebEncoders.Base64UrlDecode(request.ClientDataJson);
            ValidateClientData(clientDataBytes, "webauthn.get", cached.Challenge, expectedOrigin);

            var authDataBytes = WebEncoders.Base64UrlDecode(request.AuthenticatorData);
            var parsedAuth = ParseAuthenticatorData(authDataBytes, cached.RpId, expectAttestedCredential: false);

            // Monotonic counter replay protection (per WebAuthn spec, only enforce when either counter > 0)
            if ((key.SignatureCounter > 0 || parsedAuth.SignCount > 0) && parsedAuth.SignCount <= key.SignatureCounter)
                throw new UnauthorizedException("Hardware security key signature counter anomaly detected (possible cloned key).");

            var clientDataHash = SHA256.HashData(clientDataBytes);
            var signedData = new byte[authDataBytes.Length + clientDataHash.Length];
            Buffer.BlockCopy(authDataBytes, 0, signedData, 0, authDataBytes.Length);
            Buffer.BlockCopy(clientDataHash, 0, signedData, authDataBytes.Length, clientDataHash.Length);

            var signatureBytes = WebEncoders.Base64UrlDecode(request.Signature);
            if (!VerifyCoseSignature(key.PublicKeyCose, signedData, signatureBytes))
                throw new UnauthorizedException("Hardware security key cryptographic signature verification failed.");

            key.SignatureCounter = parsedAuth.SignCount;
            key.LastUsedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);

            return key;
        }

        private CachedChallenge ConsumeChallenge(string challengeId, string expectedPurpose)
        {
            if (string.IsNullOrWhiteSpace(challengeId))
                throw new ValidationException("Missing WebAuthn challenge identifier.");

            var cacheKey = ChallengeKey(challengeId);
            if (!_cache.TryGetValue(cacheKey, out CachedChallenge? entry) || entry == null)
                throw new ValidationException("WebAuthn challenge expired or already used. Please try again.");

            _cache.Remove(cacheKey);

            if (!string.Equals(entry.Purpose, expectedPurpose, StringComparison.Ordinal))
                throw new ValidationException("Invalid WebAuthn challenge purpose.");

            return entry;
        }

        private static void ValidateClientData(
            byte[] clientDataBytes,
            string expectedType,
            byte[] expectedChallenge,
            string expectedOrigin)
        {
            using var doc = JsonDocument.Parse(clientDataBytes);
            var root = doc.RootElement;

            var type = root.TryGetProperty("type", out var tProp) ? tProp.GetString() : null;
            if (!string.Equals(type, expectedType, StringComparison.Ordinal))
                throw new ValidationException("Invalid WebAuthn clientData type.");

            var challengeB64 = root.TryGetProperty("challenge", out var cProp) ? cProp.GetString() : null;
            if (string.IsNullOrWhiteSpace(challengeB64))
                throw new ValidationException("Missing challenge in WebAuthn clientData.");

            var actualChallenge = WebEncoders.Base64UrlDecode(challengeB64);
            if (!CryptographicOperations.FixedTimeEquals(actualChallenge, expectedChallenge))
                throw new ValidationException("WebAuthn challenge mismatch.");

            var origin = root.TryGetProperty("origin", out var oProp) ? oProp.GetString() : null;
            if (string.IsNullOrWhiteSpace(origin))
                throw new ValidationException("Missing origin in WebAuthn clientData.");

            if (!OriginsMatch(origin, expectedOrigin))
                throw new ValidationException($"WebAuthn origin mismatch: {origin}.");
        }

        private static bool OriginsMatch(string actualOrigin, string expectedOrigin)
        {
            if (string.Equals(actualOrigin.TrimEnd('/'), expectedOrigin.TrimEnd('/'), StringComparison.OrdinalIgnoreCase))
                return true;

            if (Uri.TryCreate(actualOrigin, UriKind.Absolute, out var actualUri) &&
                Uri.TryCreate(expectedOrigin, UriKind.Absolute, out var expectedUri))
            {
                return string.Equals(actualUri.Host, expectedUri.Host, StringComparison.OrdinalIgnoreCase) &&
                       string.Equals(actualUri.Scheme, expectedUri.Scheme, StringComparison.OrdinalIgnoreCase) &&
                       actualUri.Port == expectedUri.Port;
            }

            return false;
        }

        private static (byte[] AuthData, string Fmt, ReadOnlyMemory<byte> AttStmt) ParseAttestationObject(byte[] attestationBytes)
        {
            var reader = new CborReader(attestationBytes, CborConformanceMode.Lax);
            int? mapLen = reader.ReadStartMap();
            byte[]? authData = null;
            string fmt = string.Empty;

            while (mapLen == null ? reader.PeekState() != CborReaderState.EndMap : mapLen-- > 0)
            {
                var key = reader.ReadTextString();
                if (key == "authData")
                {
                    authData = reader.ReadByteString();
                }
                else if (key == "fmt")
                {
                    fmt = reader.ReadTextString();
                }
                else
                {
                    reader.SkipValue();
                }
            }
            reader.ReadEndMap();

            if (authData == null)
                throw new ValidationException("Invalid WebAuthn attestationObject: missing authData.");

            return (authData, fmt, ReadOnlyMemory<byte>.Empty);
        }

        private sealed record ParsedAuthData(
            uint SignCount,
            byte[]? CredentialId,
            byte[]? PublicKeyCose
        );

        private static ParsedAuthData ParseAuthenticatorData(byte[] authData, string expectedRpId, bool expectAttestedCredential)
        {
            if (authData.Length < 37)
                throw new ValidationException("Invalid WebAuthn authenticatorData length.");

            var expectedRpHash = SHA256.HashData(Encoding.UTF8.GetBytes(expectedRpId));
            if (!CryptographicOperations.FixedTimeEquals(authData.AsSpan(0, 32), expectedRpHash))
                throw new ValidationException("WebAuthn RP ID hash mismatch.");

            byte flags = authData[32];
            bool userPresent = (flags & 0x01) != 0;
            bool attestedCredentialIncluded = (flags & 0x40) != 0;

            if (!userPresent)
                throw new ValidationException("WebAuthn user presence (UP) flag was not set.");

            uint signCount = BinaryPrimitives.ReadUInt32BigEndian(authData.AsSpan(33, 4));

            if (!expectAttestedCredential)
                return new ParsedAuthData(signCount, null, null);

            if (!attestedCredentialIncluded || authData.Length < 55)
                throw new ValidationException("WebAuthn attested credential data missing.");

            // Bytes 37..53 are AAGUID (16 bytes), bytes 53..55 are credIdLength
            ushort credIdLen = BinaryPrimitives.ReadUInt16BigEndian(authData.AsSpan(53, 2));
            int credIdStart = 55;
            if (authData.Length < credIdStart + credIdLen)
                throw new ValidationException("Truncated WebAuthn credentialId.");

            byte[] credentialId = authData.AsSpan(credIdStart, credIdLen).ToArray();
            int coseStart = credIdStart + credIdLen;

            var coseReader = new CborReader(authData.AsMemory(coseStart), CborConformanceMode.Lax);
            var coseBytes = coseReader.ReadEncodedValue().ToArray();

            return new ParsedAuthData(signCount, credentialId, coseBytes);
        }

        private static void EnsureSupportedCoseKey(byte[] coseKeyBytes)
        {
            var (kty, alg, _, _, _, _) = DecodeCoseKey(coseKeyBytes);
            if (kty == 2 && (alg == -7 || alg == 0)) return; // EC2 ES256
            if (kty == 3 && (alg == -257 || alg == 0)) return; // RSA RS256
            throw new ValidationException($"Unsupported WebAuthn COSE key type/algorithm (kty={kty}, alg={alg}). Please use an ES256 or RS256 FIDO2 authenticator.");
        }

        private static bool VerifyCoseSignature(byte[] coseKeyBytes, byte[] signedData, byte[] signature)
        {
            var (kty, _, crv, x, y, rsaNAndE) = DecodeCoseKey(coseKeyBytes);

            if (kty == 2)
            {
                if (crv != 1 || x == null || y == null) return false;
                var ecParams = new ECParameters
                {
                    Curve = ECCurve.NamedCurves.nistP256,
                    Q = new ECPoint { X = x, Y = y }
                };
                using var ecdsa = ECDsa.Create(ecParams);
                return ecdsa.VerifyData(signedData, signature, HashAlgorithmName.SHA256, DSASignatureFormat.Rfc3279DerSequence);
            }

            if (kty == 3 && rsaNAndE.HasValue)
            {
                using var rsa = RSA.Create(new RSAParameters
                {
                    Modulus = rsaNAndE.Value.n,
                    Exponent = rsaNAndE.Value.e
                });
                return rsa.VerifyData(signedData, signature, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
            }

            return false;
        }

        private static (int Kty, int Alg, int Crv, byte[]? X, byte[]? Y, (byte[] n, byte[] e)? Rsa) DecodeCoseKey(byte[] coseKeyBytes)
        {
            var reader = new CborReader(coseKeyBytes, CborConformanceMode.Lax);
            int? len = reader.ReadStartMap();
            int kty = 0, alg = 0, crv = 0;
            byte[]? x = null, y = null, n = null, e = null;

            while (len == null ? reader.PeekState() != CborReaderState.EndMap : len-- > 0)
            {
                int key = reader.ReadInt32();
                switch (key)
                {
                    case 1: kty = reader.ReadInt32(); break;
                    case 3: alg = reader.ReadInt32(); break;
                    case -1:
                        if (kty == 3) n = reader.ReadByteString();
                        else crv = reader.ReadInt32();
                        break;
                    case -2:
                        if (kty == 3) e = reader.ReadByteString();
                        else x = reader.ReadByteString();
                        break;
                    case -3: y = reader.ReadByteString(); break;
                    default: reader.SkipValue(); break;
                }
            }
            reader.ReadEndMap();

            (byte[], byte[])? rsa = (n != null && e != null) ? (n, e) : null;
            return (kty, alg, crv, x, y, rsa);
        }

        private static string ChallengeKey(string challengeId) => $"webauthn_challenge:{challengeId}";
    }
}
