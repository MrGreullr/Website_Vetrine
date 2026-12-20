using System;
using System.Buffers.Binary;
using System.Formats.Cbor;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Caching;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using App.Infrastructure.Services.Media;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Moq;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Auth;

public class WebAuthnAndMediaPipelineTests
{
    private static ApplicationDbContext CreateDbContext()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["SecuritySettings:EncryptionKey"] = "00000000000000000000000000000000"
            })
            .Build();

        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase($"webauthn_test_{Guid.NewGuid():N}")
            .Options;

        return new ApplicationDbContext(options, config);
    }

    private static Mock<UserManager<ApplicationUser>> CreateUserManagerMock(ApplicationUser user)
    {
        var store = new Mock<IUserStore<ApplicationUser>>();
        var mgr = new Mock<UserManager<ApplicationUser>>(store.Object, null!, null!, null!, null!, null!, null!, null!, null!);
        mgr.Setup(m => m.FindByIdAsync(user.Id.ToString())).ReturnsAsync(user);
        mgr.Setup(m => m.FindByEmailAsync(user.Email!)).ReturnsAsync(user);
        mgr.Setup(m => m.UpdateAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(IdentityResult.Success);
        return mgr;
    }

    private static byte[] BuildCoseEs256Key(ECParameters ec)
    {
        var writer = new CborWriter(CborConformanceMode.Lax);
        writer.WriteStartMap(5);
        writer.WriteInt32(1); writer.WriteInt32(2); // kty = EC2
        writer.WriteInt32(3); writer.WriteInt32(-7); // alg = ES256
        writer.WriteInt32(-1); writer.WriteInt32(1); // crv = P-256
        writer.WriteInt32(-2); writer.WriteByteString(ec.Q.X!);
        writer.WriteInt32(-3); writer.WriteByteString(ec.Q.Y!);
        writer.WriteEndMap();
        return writer.Encode();
    }

    private static byte[] BuildAttestationObject(string rpId, byte[] credId, byte[] coseKey, uint signCount = 1)
    {
        var rpHash = SHA256.HashData(Encoding.UTF8.GetBytes(rpId));
        var authData = new byte[37 + 16 + 2 + credId.Length + coseKey.Length];
        Buffer.BlockCopy(rpHash, 0, authData, 0, 32);
        authData[32] = 0x41; // UP (0x01) + AT (0x40)
        BinaryPrimitives.WriteUInt32BigEndian(authData.AsSpan(33, 4), signCount);
        // 16 bytes zero AAGUID at 37..53
        BinaryPrimitives.WriteUInt16BigEndian(authData.AsSpan(53, 2), (ushort)credId.Length);
        Buffer.BlockCopy(credId, 0, authData, 55, credId.Length);
        Buffer.BlockCopy(coseKey, 0, authData, 55 + credId.Length, coseKey.Length);

        var writer = new CborWriter(CborConformanceMode.Lax);
        writer.WriteStartMap(3);
        writer.WriteTextString("fmt"); writer.WriteTextString("none");
        writer.WriteTextString("attStmt"); writer.WriteStartMap(0); writer.WriteEndMap();
        writer.WriteTextString("authData"); writer.WriteByteString(authData);
        writer.WriteEndMap();
        return writer.Encode();
    }

    private static byte[] BuildAssertionAuthData(string rpId, uint signCount)
    {
        var rpHash = SHA256.HashData(Encoding.UTF8.GetBytes(rpId));
        var authData = new byte[37];
        Buffer.BlockCopy(rpHash, 0, authData, 0, 32);
        authData[32] = 0x01; // UP
        BinaryPrimitives.WriteUInt32BigEndian(authData.AsSpan(33, 4), signCount);
        return authData;
    }

    [Fact]
    public async Task WebAuthn_RegisterAndPasskeyLogin_VerifiesSignatureAndEnforcesSignCount()
    {
        using var db = CreateDbContext();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "operator@example.com",
            UserName = "operator@example.com",
            FirstName = "Ada",
            LastName = "Lovelace",
            IsActive = true
        };

        var userManager = CreateUserManagerMock(user);
        var authService = new Mock<IAuthService>();
        authService.Setup(a => a.IssueSessionForUserAsync(user.Id))
            .ReturnsAsync(new AuthResponseDto
            {
                UserId = user.Id,
                Email = user.Email!,
                FirstName = user.FirstName,
                LastName = user.LastName,
                IsSuccess = true,
                Token = "jwt-passkey-token"
            });

        using var cache = new MemoryCache(new MemoryCacheOptions());
        var svc = new WebAuthnService(db, userManager.Object, authService.Object, cache);

        // 1. Register ES256 credential
        var regOpts = await svc.CreateRegistrationOptionsAsync(user.Id, "localhost", "Enterprise Platform");
        using var ecdsa = ECDsa.Create(ECCurve.NamedCurves.nistP256);
        var ecParams = ecdsa.ExportParameters(false);
        var credId = RandomNumberGenerator.GetBytes(16);
        var coseKey = BuildCoseEs256Key(ecParams);
        var attObj = BuildAttestationObject("localhost", credId, coseKey, signCount: 1);
        var clientDataReg = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
        {
            type = "webauthn.create",
            challenge = regOpts.Challenge,
            origin = "https://localhost:58228"
        }));

        var summary = await svc.CompleteRegistrationAsync(
            user.Id,
            new WebAuthnRegisterCompleteDto(
                ChallengeId: regOpts.ChallengeId,
                TokenName: "YubiKey 5C",
                CredentialId: WebEncoders.Base64UrlEncode(credId),
                ClientDataJson: WebEncoders.Base64UrlEncode(clientDataReg),
                AttestationObject: WebEncoders.Base64UrlEncode(attObj),
                Transports: "usb"),
            "https://localhost:58228",
            "localhost");

        Assert.Equal("YubiKey 5C", summary.Name);
        Assert.True(user.HardwareTokenBound);

        // 2. Passkey Login with valid assertion (signCount = 2 > 1)
        var assertOpts = await svc.CreateAssertionOptionsAsync(user.Email, "localhost");
        var clientDataGet = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
        {
            type = "webauthn.get",
            challenge = assertOpts.Challenge,
            origin = "https://localhost:58228"
        }));
        var assertAuthData = BuildAssertionAuthData("localhost", signCount: 2);
        var signedPayload = new byte[assertAuthData.Length + 32];
        Buffer.BlockCopy(assertAuthData, 0, signedPayload, 0, assertAuthData.Length);
        Buffer.BlockCopy(SHA256.HashData(clientDataGet), 0, signedPayload, assertAuthData.Length, 32);
        var sig = ecdsa.SignData(signedPayload, HashAlgorithmName.SHA256, DSASignatureFormat.Rfc3279DerSequence);

        var loginRes = await svc.CompletePasskeyLoginAsync(
            new WebAuthnAssertionCompleteDto(
                ChallengeId: assertOpts.ChallengeId,
                CredentialId: summary.CredentialId,
                ClientDataJson: WebEncoders.Base64UrlEncode(clientDataGet),
                AuthenticatorData: WebEncoders.Base64UrlEncode(assertAuthData),
                Signature: WebEncoders.Base64UrlEncode(sig)),
            "https://localhost:58228",
            "localhost");

        Assert.True(loginRes.IsSuccess);
        Assert.Equal("jwt-passkey-token", loginRes.Token);

        // 3. Replay attack with stale signCount (1 <= 2) must be rejected
        var replayOpts = await svc.CreateAssertionOptionsAsync(user.Email, "localhost");
        var replayClientData = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
        {
            type = "webauthn.get",
            challenge = replayOpts.Challenge,
            origin = "https://localhost:58228"
        }));
        var replayAuthData = BuildAssertionAuthData("localhost", signCount: 1);
        var replayPayload = new byte[replayAuthData.Length + 32];
        Buffer.BlockCopy(replayAuthData, 0, replayPayload, 0, replayAuthData.Length);
        Buffer.BlockCopy(SHA256.HashData(replayClientData), 0, replayPayload, replayAuthData.Length, 32);
        var replaySig = ecdsa.SignData(replayPayload, HashAlgorithmName.SHA256, DSASignatureFormat.Rfc3279DerSequence);

        await Assert.ThrowsAsync<UnauthorizedException>(() => svc.CompletePasskeyLoginAsync(
            new WebAuthnAssertionCompleteDto(
                ChallengeId: replayOpts.ChallengeId,
                CredentialId: summary.CredentialId,
                ClientDataJson: WebEncoders.Base64UrlEncode(replayClientData),
                AuthenticatorData: WebEncoders.Base64UrlEncode(replayAuthData),
                Signature: WebEncoders.Base64UrlEncode(replaySig)),
            "https://localhost:58228",
            "localhost"));
    }

    [Fact]
    public async Task RegisterHardwareTokenAsync_PreservesSecurityStamp()
    {
        using var db = CreateDbContext();
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            Email = "admin@example.com",
            SecurityStamp = "original-stamp"
        };
        var userManager = CreateUserManagerMock(user);
        var cacheInvalidator = new Mock<ICacheInvalidator>();
        var userSvc = new UserService(userManager.Object, db, cacheInvalidator.Object);

        await userSvc.RegisterHardwareTokenAsync(user.Id, new HardwareTokenRegistrationDto("My Key", "key-1"));

        Assert.True(user.HardwareTokenBound);
        userManager.Verify(m => m.UpdateSecurityStampAsync(It.IsAny<ApplicationUser>()), Times.Never);
    }

    [Fact]
    public async Task ImageCompressionHelper_UsesLighthouse100DefaultProfileAndDownscalesToWebp()
    {
        Assert.Equal(78, ImageCompressionHelper.DefaultQuality);
        Assert.Equal(1600, ImageCompressionHelper.DefaultMaxWidth);
        Assert.Equal(1200, ImageCompressionHelper.DefaultMaxHeight);

        using var inputStream = new MemoryStream();
        using (var img = new Image<Rgba32>(2400, 1800))
        {
            await img.SaveAsPngAsync(inputStream);
        }
        inputStream.Position = 0;

        await using var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream);
        using var processed = await Image.LoadAsync(outputStream);

        Assert.True(processed.Width <= 1600);
        Assert.True(processed.Height <= 1200);
        Assert.Null(processed.Metadata.ExifProfile);
    }
}
