using App.Infrastructure.Persistence.Configurations;
using FluentAssertions;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Persistence
{
    public class AesEncryptionConverterTests
    {
        private readonly string _testKey = "12345678901234567890123456789012"; // 32 chars for AES-256

        [Fact]
        public void Converter_Should_EncryptAndDecrypt_String_Successfully()
        {
            // Arrange
            var converter = new AesEncryptionConverter(_testKey);
            var originalString = "JohnDoe_SecretData";

            // Act
            var convertToProvider = converter.ConvertToProviderExpression.Compile();
            var convertFromProvider = converter.ConvertFromProviderExpression.Compile();

            var encrypted = convertToProvider(originalString);
            var decrypted = convertFromProvider(encrypted);

            // Assert
            encrypted.Should().NotBeNullOrEmpty();
            encrypted.Should().NotBe(originalString);
            decrypted.Should().Be(originalString);
        }

        [Fact]
        public void Converter_Should_Handle_EmptyStrings_Gracefully()
        {
            // Arrange
            var converter = new AesEncryptionConverter(_testKey);
            var emptyString = "";

            // Act
            var convertToProvider = converter.ConvertToProviderExpression.Compile();
            var convertFromProvider = converter.ConvertFromProviderExpression.Compile();

            var encrypted = convertToProvider(emptyString);
            var decrypted = convertFromProvider(encrypted);

            // Assert
            decrypted.Should().Be(emptyString);
        }

        [Fact]
        public void Converter_Should_Decrypt_Legacy_PBKDF2_Ciphertext_Successfully()
        {
            // Arrange: Generate legacy payload without format version header byte
            var plainText = "LegacyUser_SecretData";
            var salt = new byte[16];
            System.Security.Cryptography.RandomNumberGenerator.Fill(salt);
            var key = System.Security.Cryptography.Rfc2898DeriveBytes.Pbkdf2(_testKey, salt, 100_000, System.Security.Cryptography.HashAlgorithmName.SHA256, 32);
            var nonce = new byte[12];
            System.Security.Cryptography.RandomNumberGenerator.Fill(nonce);
            var plainBytes = System.Text.Encoding.UTF8.GetBytes(plainText);
            var cipherBytes = new byte[plainBytes.Length];
            var tag = new byte[16];

            using (var aesGcm = new System.Security.Cryptography.AesGcm(key, 16))
            {
                aesGcm.Encrypt(nonce, plainBytes, cipherBytes, tag);
            }

            var legacyPayload = new byte[16 + 12 + 16 + cipherBytes.Length];
            Buffer.BlockCopy(salt, 0, legacyPayload, 0, 16);
            Buffer.BlockCopy(nonce, 0, legacyPayload, 16, 12);
            Buffer.BlockCopy(tag, 0, legacyPayload, 16 + 12, 16);
            Buffer.BlockCopy(cipherBytes, 0, legacyPayload, 16 + 12 + 16, cipherBytes.Length);
            var legacyBase64 = Convert.ToBase64String(legacyPayload);

            // Act
            var converter = new AesEncryptionConverter(_testKey);
            var convertFromProvider = converter.ConvertFromProviderExpression.Compile();
            var decrypted = convertFromProvider(legacyBase64);

            // Assert
            decrypted.Should().Be(plainText);
        }
    }
}