using App.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace App.Infrastructure.Persistence.Configurations
{
    public class VisitorSubmissionMediaAssetConfiguration : IEntityTypeConfiguration<VisitorSubmissionMediaAsset>
    {
        public void Configure(EntityTypeBuilder<VisitorSubmissionMediaAsset> builder)
        {
            builder.ToTable("VisitorSubmissionMediaAssets");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.DisplayOrder)
                .IsRequired()
                .HasDefaultValue(0);

            // Configure the relationship to MediaAsset as OPTIONAL.
            // This prevents EF Core from throwing when a globally-filtered MediaAsset is referenced.
            builder.HasOne(x => x.MediaAsset)
                .WithMany()
                .HasForeignKey(x => x.MediaAssetId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);

            builder.HasIndex(x => x.VisitorSubmissionId);
            builder.HasIndex(x => x.MediaAssetId);
            builder.HasIndex(x => new { x.VisitorSubmissionId, x.DisplayOrder });

            // Mirroring the parent's IsDeleted state
            builder.HasQueryFilter(x => !x.VisitorSubmission.IsDeleted);
        }
    }
}