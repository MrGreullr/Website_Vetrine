using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using App.Infrastructure.Identity;

namespace App.Infrastructure.Persistence.Configurations
{
    public class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
    {
        private readonly string _encryptionKey;

        public ApplicationUserConfiguration(string encryptionKey)
        {
            _encryptionKey = encryptionKey;
        }

        public void Configure(EntityTypeBuilder<ApplicationUser> builder)
        {
            builder.ToTable("Users");
            builder.Property(u => u.FirstName).HasMaxLength(100).IsRequired();
            builder.Property(u => u.LastName).HasMaxLength(100).IsRequired();
            builder.Property(u => u.IsActive).HasDefaultValue(true);

            // Encryption Logic applied cleanly
            var encryptionConverter = new AesEncryptionConverter(_encryptionKey);
            var nullableEncryptionConverter = new NullableAesEncryptionConverter(_encryptionKey);

            builder.Property(u => u.FirstName).HasConversion(encryptionConverter);
            builder.Property(u => u.LastName).HasConversion(encryptionConverter);
            builder.Property(u => u.PhoneNumber).HasConversion(nullableEncryptionConverter);

            // Fix decimal precision warning
            builder.Property(u => u.BanDurationDays).HasPrecision(18, 2);
        }
    }
}
