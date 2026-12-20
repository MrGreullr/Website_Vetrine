using System;
using System.Security.Cryptography;
using System.Text;

namespace App.Application.Common.Cryptography
{
    /// <summary>
    /// Authenticated AES-256-GCM column cryptography with high-performance HKDF key derivation
    /// (RFC 5869) and automatic backward-compatible fallback for legacy PBKDF2 payloads.
    /// </summary>
    public static class AesCryptography
    {
        private const byte FormatVersion = 0x01;
        private const int SaltSize = 16;
        private const int NonceSize = 12;
        private const int TagSize = 16;
        private const int LegacyPbkdf2Iterations = 100_000;
        private static readonly byte[] HkdfInfo = Encoding.UTF8.GetBytes("AppPlatform-AesGcm-ColumnEncryption");

        public static string Encrypt(string plainText, string password)
        {
            if (string.IsNullOrEmpty(plainText)) return plainText;

            // 1. Generate random salt
            byte[] salt = new byte[SaltSize];
            RandomNumberGenerator.Fill(salt);

            // 2. Derive 256-bit key using HKDF (sub-microsecond execution, zero CPU lockup)
            byte[] key = HKDF.DeriveKey(HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(password ?? ""), 32, salt, HkdfInfo);

            // 3. Generate random 12-byte Nonce
            byte[] nonce = new byte[NonceSize];
            RandomNumberGenerator.Fill(nonce);

            // 4. Prepare buffers for Tag and Ciphertext
            byte[] plainBytes = Encoding.UTF8.GetBytes(plainText);
            byte[] cipherBytes = new byte[plainBytes.Length];
            byte[] tag = new byte[TagSize];

            // 5. Encrypt with AES-GCM (Authenticated Encryption)
            using (var aesGcm = new AesGcm(key, TagSize))
            {
                aesGcm.Encrypt(nonce, plainBytes, cipherBytes, tag);
            }

            // 6. Combine payload: [Version (1) | Salt (16) | Nonce (12) | Tag (16) | Cipher]
            byte[] result = new byte[1 + SaltSize + NonceSize + TagSize + cipherBytes.Length];
            result[0] = FormatVersion;
            Buffer.BlockCopy(salt, 0, result, 1, SaltSize);
            Buffer.BlockCopy(nonce, 0, result, 1 + SaltSize, NonceSize);
            Buffer.BlockCopy(tag, 0, result, 1 + SaltSize + NonceSize, TagSize);
            Buffer.BlockCopy(cipherBytes, 0, result, 1 + SaltSize + NonceSize + TagSize, cipherBytes.Length);

            return Convert.ToBase64String(result);
        }

        public static string Decrypt(string cipherText, string password)
        {
            if (string.IsNullOrEmpty(cipherText)) return cipherText;

            byte[] fullCipher = Convert.FromBase64String(cipherText);

            int modernHeaderSize = 1 + SaltSize + NonceSize + TagSize;

            // 1. Fast Path: Modern format starting with FormatVersion
            if (fullCipher.Length >= modernHeaderSize && fullCipher[0] == FormatVersion)
            {
                try
                {
                    byte[] salt = new byte[SaltSize];
                    byte[] nonce = new byte[NonceSize];
                    byte[] tag = new byte[TagSize];
                    byte[] cipherBytes = new byte[fullCipher.Length - modernHeaderSize];

                    Buffer.BlockCopy(fullCipher, 1, salt, 0, SaltSize);
                    Buffer.BlockCopy(fullCipher, 1 + SaltSize, nonce, 0, NonceSize);
                    Buffer.BlockCopy(fullCipher, 1 + SaltSize + NonceSize, tag, 0, TagSize);
                    Buffer.BlockCopy(fullCipher, modernHeaderSize, cipherBytes, 0, cipherBytes.Length);

                    byte[] key = HKDF.DeriveKey(HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(password ?? ""), 32, salt, HkdfInfo);
                    byte[] plainBytes = new byte[cipherBytes.Length];

                    using (var aesGcm = new AesGcm(key, TagSize))
                    {
                        aesGcm.Decrypt(nonce, cipherBytes, tag, plainBytes);
                    }

                    return Encoding.UTF8.GetString(plainBytes);
                }
                catch (CryptographicException)
                {
                    // Fall through to legacy path in case of collision or legacy payload starting with 0x01
                }
            }

            // 2. Backward Compatibility Path: Legacy PBKDF2 format [Salt (16) | Nonce (12) | Tag (16) | Cipher]
            int legacyHeaderSize = SaltSize + NonceSize + TagSize;
            if (fullCipher.Length >= legacyHeaderSize)
            {
                byte[] salt = new byte[SaltSize];
                byte[] nonce = new byte[NonceSize];
                byte[] tag = new byte[TagSize];
                byte[] cipherBytes = new byte[fullCipher.Length - legacyHeaderSize];

                Buffer.BlockCopy(fullCipher, 0, salt, 0, SaltSize);
                Buffer.BlockCopy(fullCipher, SaltSize, nonce, 0, NonceSize);
                Buffer.BlockCopy(fullCipher, SaltSize + NonceSize, tag, 0, TagSize);
                Buffer.BlockCopy(fullCipher, legacyHeaderSize, cipherBytes, 0, cipherBytes.Length);

                byte[] key = Rfc2898DeriveBytes.Pbkdf2(password ?? "", salt, LegacyPbkdf2Iterations, HashAlgorithmName.SHA256, 32);

                byte[] plainBytes = new byte[cipherBytes.Length];
                using (var aesGcm = new AesGcm(key, TagSize))
                {
                    aesGcm.Decrypt(nonce, cipherBytes, tag, plainBytes);
                }

                return Encoding.UTF8.GetString(plainBytes);
            }

            throw new CryptographicException("Invalid ciphertext format or length.");
        }
    }
}