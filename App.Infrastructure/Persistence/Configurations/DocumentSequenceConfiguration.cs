using App.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;


namespace App.Infrastructure.Persistence.Configurations
{
    public class DocumentSequenceConfiguration : IEntityTypeConfiguration<DocumentSequence>
    {
        private readonly string _encryptionKey;

        public DocumentSequenceConfiguration(string encryptionKey)
        {
            _encryptionKey = encryptionKey;
        }
        public void Configure(EntityTypeBuilder<DocumentSequence> builder)
        {
            builder.HasIndex(e => new { e.Prefix, e.Year }).IsUnique();
        }
    }
}
