using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System;
using App.Domain.Entities;
using App.Domain.Entities.Notifications;
using App.Domain.Entities.Catalog;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence.Configurations;

namespace App.Infrastructure.Persistence
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser, ApplicationRole, Guid>
    {
        private readonly string _encryptionKey;

        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IConfiguration configuration)
            : base(options)
        {
            _encryptionKey = configuration["SecuritySettings:EncryptionKey"]
                 ?? throw new InvalidOperationException("SecuritySettings:EncryptionKey is required.");
        }

        public virtual DbSet<JwtBlacklist> JwtBlacklists { get; set; }
        public virtual DbSet<AuditTrail> AuditTrails { get; set; }
        public virtual DbSet<DocumentSequence> DocumentSequences { get; set; }
        public virtual DbSet<MediaAsset> MediaAssets { get; set; }
        public virtual DbSet<SystemSetting> SystemSettings { get; set; }
        public virtual DbSet<AuditOutboxMessage> AuditOutboxMessages { get; set; }
        public virtual DbSet<SecurityAuditLog> SecurityAuditLogs { get; set; }
        public virtual DbSet<Notification> Notifications { get; set; }
        public virtual DbSet<VisitorSubmission> VisitorSubmissions { get; set; }
        public virtual DbSet<VisitorSubmissionMediaAsset> VisitorSubmissionMediaAssets { get; set; }
        public virtual DbSet<CatalogItem> CatalogItems { get; set; }
        public virtual DbSet<ItemVariant> ItemVariants { get; set; }
        public virtual DbSet<UserHardwareKey> UserHardwareKeys { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            builder.Entity<AuditOutboxMessage>(entity =>
            {
                entity.HasIndex(e => new { e.ProcessedOn, e.NextRetryAt, e.OccurredOn })
                      .HasFilter(Database.IsNpgsql() ? "\"ProcessedOn\" IS NULL" : "[ProcessedOn] IS NULL")
                      .HasDatabaseName("IX_AuditOutboxMessages_Pending");
            });

            builder.Entity<SecurityAuditLog>(entity =>
            {
                entity.HasIndex(e => e.UserId);
                entity.HasIndex(e => e.EventType);
                entity.HasIndex(e => e.Timestamp);
                entity.HasIndex(e => e.CorrelationId);
                entity.HasIndex(e => e.SequenceNumber);
                entity.HasIndex(e => new { e.EventType, e.Timestamp });
            });

            builder.Entity<UserHardwareKey>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.UserId);
                entity.HasIndex(e => e.CredentialId).IsUnique();
                entity.Property(e => e.Name).HasMaxLength(150).IsRequired();
                entity.Property(e => e.CredentialId).HasMaxLength(512).IsRequired();
                entity.Property(e => e.Transports).HasMaxLength(256);
                entity.HasOne<ApplicationUser>()
                      .WithMany()
                      .HasForeignKey(e => e.UserId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            builder.ApplyConfiguration(new ApplicationUserConfiguration(_encryptionKey));
            builder.ApplyConfiguration(new AuditTrailConfiguration());
            builder.ApplyConfiguration(new DocumentSequenceConfiguration(_encryptionKey));
            builder.ApplyConfiguration(new MediaAssetConfiguration());
            builder.ApplyConfiguration(new NotificationConfiguration());
            builder.ApplyConfiguration(new SystemSettingConfiguration());
            builder.ApplyConfiguration(new VisitorSubmissionConfiguration());
            builder.ApplyConfiguration(new VisitorSubmissionMediaAssetConfiguration());
            builder.ApplyConfiguration(new CatalogItemConfiguration());
            builder.ApplyConfiguration(new ItemVariantConfiguration());

            if (Database.IsNpgsql())
            {
                // PostgreSQL uses its system xmin column for optimistic concurrency;
                // SQL Server's byte[] timestamp/rowversion columns do not exist there.
                builder.Entity<MediaAsset>().Ignore(x => x.RowVersion);
                builder.Entity<MediaAsset>().Property<uint>("xmin").IsRowVersion();
                builder.Entity<VisitorSubmission>().Ignore(x => x.RowVersion);
                builder.Entity<VisitorSubmission>().Property<uint>("xmin").IsRowVersion();
            }

            if (Database.ProviderName == "Microsoft.EntityFrameworkCore.Sqlite")
            {
                builder.Entity<MediaAsset>()
                    .Property(x => x.RowVersion)
                    .HasDefaultValue(new byte[] { 1 });

                builder.Entity<VisitorSubmission>()
                    .Property(x => x.RowVersion)
                    .HasDefaultValue(new byte[] { 1 });
            }
        }
    }
}