using App.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace App.Infrastructure.Persistence.Configurations;

public class MediaAssetConfiguration : IEntityTypeConfiguration<MediaAsset>
{
    public void Configure(EntityTypeBuilder<MediaAsset> builder)
    {
        builder.ToTable("MediaAssets");

        builder.HasKey(x => x.Id);

        // Tell EF Core the DB generates the GUID (postgres gen_random_uuid / SQL NEWID)
        builder.Property(x => x.Id)
            .ValueGeneratedOnAdd();

        builder.Property(x => x.OriginalFileName)
            .IsRequired()
            .HasMaxLength(255);

        builder.Property(x => x.SystemFileName)
            .IsRequired()
            .HasMaxLength(255);

        builder.Property(x => x.Path)
            .IsRequired()
            .HasMaxLength(1000);

        builder.Property(x => x.Extension)
            .HasMaxLength(20);

        builder.Property(x => x.ContentType)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(x => x.ModuleContext)
            .IsRequired()
            .HasMaxLength(100);

        builder.HasIndex(x => x.ModuleContext);
        builder.HasIndex(x => x.IsExternal);

        // FIX: Was !x.IsActive (showed only deleted). Now x.IsActive (shows only active).
        builder.HasQueryFilter(x => x.IsActive);
    }
}