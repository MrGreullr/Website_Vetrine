using App.Application.Common.Cryptography;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace App.Infrastructure.Persistence.Configurations
{
    /// <summary>
    /// An ultra-thin wrapper that connects Entity Framework to our pure cryptography utility.
    /// </summary>
    public class AesEncryptionConverter : ValueConverter<string, string>
    {
        public AesEncryptionConverter(string key)
            : base(
                v => AesCryptography.Encrypt(v, key),
                v => AesCryptography.Decrypt(v, key),
                new ConverterMappingHints(size: 256))
        {
        }
    }

    /// <summary>
    /// Converter for nullable string properties (e.g. PhoneNumber).
    /// </summary>
    public class NullableAesEncryptionConverter : ValueConverter<string?, string?>
    {
        public NullableAesEncryptionConverter(string key)
            : base(
                v => string.IsNullOrEmpty(v) ? v : AesCryptography.Encrypt(v, key),
                v => string.IsNullOrEmpty(v) ? v : AesCryptography.Decrypt(v, key),
                new ConverterMappingHints(size: 256))
        {
        }
    }
}
