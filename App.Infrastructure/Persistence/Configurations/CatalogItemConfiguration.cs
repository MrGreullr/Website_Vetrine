using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using App.Domain.Entities.Catalog;

namespace App.Infrastructure.Persistence.Configurations
{
    public class CatalogItemConfiguration : IEntityTypeConfiguration<CatalogItem>
    {
        public void Configure(EntityTypeBuilder<CatalogItem> builder)
        {
            builder.ToTable("CatalogItems");

            builder.HasKey(x => x.Id);

            // String constraints
            builder.Property(x => x.Name).IsRequired().HasMaxLength(255);
            builder.Property(x => x.Slug).HasMaxLength(255);
            builder.Property(x => x.Developer).HasMaxLength(255);
            builder.Property(x => x.Location).HasMaxLength(500);
            builder.Property(x => x.DeliveryDate).HasMaxLength(100);
            builder.Property(x => x.Status).HasMaxLength(100);
            builder.Property(x => x.ShortDescription).HasMaxLength(1000);
            builder.Property(x => x.IsFeatured).HasDefaultValue(false);
            builder.Property(x => x.HasDiscount).HasDefaultValue(false);
            builder.Property(x => x.DiscountText).HasMaxLength(100);
            builder.Property(x => x.SeoDescription).HasMaxLength(320);
            builder.Property(x => x.TranslationsJson).IsRequired().HasDefaultValue("{}");

            // MediaAsset Relationship (Optional + SetNull to prevent global filter conflicts)
            builder.HasOne(x => x.HeroImageMediaAsset)
                .WithMany()
                .HasForeignKey(x => x.HeroImageMediaAssetId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);

            // Map Complex Types as JSON Columns
            builder.OwnsMany(p => p.Stats, statsBuilder =>
            {
                statsBuilder.ToJson();
                statsBuilder.Property(s => s.Label).HasMaxLength(100);
                statsBuilder.Property(s => s.Value).HasMaxLength(100);
            });

            builder.OwnsOne(p => p.Vision, visionBuilder =>
            {
                visionBuilder.ToJson();
                visionBuilder.OwnsMany(v => v.Images);
            });

            builder.OwnsOne(p => p.Materials, materialsBuilder =>
            {
                materialsBuilder.ToJson();
                materialsBuilder.OwnsMany(m => m.MainSpecs);
                materialsBuilder.OwnsMany(m => m.TechHighlights);
            });

            // Ignore computed agnostic accessors
            builder.Ignore(x => x.Subtitle);
            builder.Ignore(x => x.Category);
            builder.Ignore(x => x.ReferencePeriod);
            builder.Ignore(x => x.Overview);
            builder.Ignore(x => x.Specifications);
            builder.Ignore(x => x.Variants);

            // Indexes and Filters
            builder.HasIndex(x => x.TenantId);
            builder.HasIndex(x => x.Slug);
            builder.HasIndex(x => x.Status);
            builder.HasIndex(x => x.HeroImageMediaAssetId);
            builder.HasIndex(x => x.IsFeatured);

            // Apply Global Query Filter for soft delete
            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
