using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using App.Domain.Entities.Catalog;

namespace App.Infrastructure.Persistence.Configurations
{
    public class ItemVariantConfiguration : IEntityTypeConfiguration<ItemVariant>
    {
        public void Configure(EntityTypeBuilder<ItemVariant> builder)
        {
            builder.ToTable("ItemVariants");

            builder.HasKey(x => x.Id);

            // String constraints
            builder.Property(x => x.Level).HasMaxLength(50);
            builder.Property(x => x.Typology).HasMaxLength(100);
            builder.Property(x => x.Title).HasMaxLength(255);
            builder.Property(x => x.DimensionSpec).HasColumnName("SurfaceHabitable").HasMaxLength(50);
            builder.Property(x => x.SurfaceExt).HasMaxLength(50);
            builder.Property(x => x.Price).HasPrecision(18, 2);
            builder.Property(x => x.OriginalPrice).HasPrecision(18, 2);
            builder.Property(x => x.HasDiscount).HasDefaultValue(false);
            builder.Property(x => x.DiscountText).HasMaxLength(100);
            builder.Property(x => x.TranslationsJson).IsRequired().HasDefaultValue("{}");

            // Primitive Collection
            builder.Property(x => x.Rooms);

            // CatalogItem Relationship
            builder.HasOne(x => x.Project)
                .WithMany(p => p.Units)
                .HasForeignKey(x => x.ProjectId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);

            // MediaAsset Relationship (Document / Attachment)
            builder.HasOne(x => x.BlueprintMediaAsset)
                .WithMany()
                .HasForeignKey(x => x.BlueprintMediaAssetId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);

            // MediaAsset Relationship (Cover Image)
            builder.HasOne(x => x.CoverImageMediaAsset)
                .WithMany()
                .HasForeignKey(x => x.CoverImageMediaAssetId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);

            // Ignore computed agnostic accessors
            builder.Ignore(x => x.VariantName);
            builder.Ignore(x => x.ReferenceCode);
            builder.Ignore(x => x.Subtitle);
            builder.Ignore(x => x.DocumentAttachmentMediaAssetId);
            builder.Ignore(x => x.DocumentAttachmentMediaAsset);
            builder.Ignore(x => x.Attributes);

            // Indexes and Filters
            builder.HasIndex(x => x.ProjectId);
            builder.HasIndex(x => x.Typology);
            builder.HasIndex(x => x.BlueprintMediaAssetId);
            builder.HasIndex(x => x.CoverImageMediaAssetId);

            // Apply Global Query Filter for soft delete
            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
