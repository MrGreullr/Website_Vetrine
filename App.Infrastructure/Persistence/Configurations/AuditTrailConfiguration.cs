using App.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace App.Infrastructure.Persistence.Configurations
{
    public class AuditTrailConfiguration : IEntityTypeConfiguration<AuditTrail>
    {
        public void Configure(EntityTypeBuilder<AuditTrail> builder)
        {
            builder.Property(e => e.OldValues);
            builder.Property(e => e.NewValues);
            builder.Property(e => e.AffectedColumns);

            builder.HasIndex(e => e.UserId);
            builder.HasIndex(e => e.AuditType);
            builder.HasIndex(e => e.CorrelationId);
            builder.HasIndex(e => e.Timestamp);
            builder.HasIndex(e => e.SourceIp);
            builder.HasIndex(e => e.SequenceNumber);
            builder.HasIndex(e => new { e.TableName, e.PrimaryKey });
            builder.HasIndex(e => new { e.TableName, e.DateTime });
            builder.HasIndex(e => new { e.DateTime, e.AuditType });
            builder.HasIndex(e => new { e.CorrelationId, e.Timestamp });
        }
    }
}
