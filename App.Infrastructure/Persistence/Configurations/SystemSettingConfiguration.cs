using App.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace App.Infrastructure.Persistence.Configurations
{
    // Fix: Added IEntityTypeConfiguration<SystemSetting>
    public class SystemSettingConfiguration : IEntityTypeConfiguration<SystemSetting>
    {
        public void Configure(EntityTypeBuilder<SystemSetting> builder)
        {
            builder.ToTable("SystemSettings");

            builder.HasKey(x => x.Id);

            // Key constraint: Setting key is required and indexed for fast service lookups
            builder.Property(x => x.Key)
                .IsRequired()
                .HasMaxLength(150);

            // Value constraint: Accommodates standard strings, numbers, or large JSON payloads (unbounded NVARCHAR(MAX) / text)
            builder.Property(x => x.Value)
                .IsRequired();

            // Optional description explaining what the setting controls
            builder.Property(x => x.Description)
                .IsRequired(false)
                .HasMaxLength(500);

            // Unique index on Key guarantees no duplicate settings and optimizes GetValueAsync queries
            builder.HasIndex(x => x.Key)
                .IsUnique();

            // Index for multi-tenant isolation queries if tenant-level settings are used
            builder.HasIndex(x => x.TenantId);

            // Global query filter for soft deletion
            builder.HasQueryFilter(x => x.IsActive);
        }
    }
}