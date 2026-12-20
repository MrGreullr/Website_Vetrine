using App.Domain.Auditing;
using App.Domain.Enums;
using System;
using System.ComponentModel.DataAnnotations;

namespace App.Domain.Entities
{
    public class AuditTrail : BaseEntity
    {
        [Required, MaxLength(100)]
        public string TableName { get; set; } = string.Empty;

        public AuditType AuditType { get; set; }

        /// <summary>
        /// Classification category for the audit event (DataChange, SecurityEvent, etc.)
        /// </summary>
        public AuditCategory Category { get; set; } = AuditCategory.DataChange;

        // The ID(s) of the affected record, serialized as JSON (supports composite keys)
        [Required]
        public string PrimaryKey { get; set; } = string.Empty;

        // JSON snapshot of data BEFORE the change
        public string? OldValues { get; set; }

        // JSON snapshot of data AFTER the change
        public string? NewValues { get; set; }

        // JSON array of columns that were modified (helps with UI filtering later)
        public string? AffectedColumns { get; set; }
        public Guid? UserId { get; set; }
        public string? UserEmail { get; set; }

        [Obsolete("Use SourceIp instead. This field was never populated and is retained only for backward compatibility.")]
        [MaxLength(100)]
        public string? Computer { get; set; }

        /// <summary>
        /// UTC timestamp with explicit offset for standards compliance (NIST 800-53 AU-8).
        /// </summary>
        public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;

        // Legacy DateTime property for backward compatibility during migration.
        // TODO: Remove after all consumers migrate to Timestamp.
        public DateTime DateTime { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Correlation ID that groups all audit events from the same HTTP request or background job.
        /// </summary>
        [MaxLength(100)]
        public string? CorrelationId { get; set; }

        /// <summary>
        /// The API endpoint or request path that triggered the change (e.g., /api/realestate).
        /// </summary>
        [MaxLength(500)]
        public string? RequestPath { get; set; }

        /// <summary>
        /// Source IP address of the client that made the request.
        /// </summary>
        [MaxLength(50)]
        public string? SourceIp { get; set; }

        /// <summary>
        /// User-Agent header of the client that made the request.
        /// </summary>
        [MaxLength(500)]
        public string? UserAgent { get; set; }

        /// <summary>
        /// SHA-256 integrity hash for tamper-evidence. Recomputed and verified via /api/audits/data-ledger/verify.
        /// </summary>
        [MaxLength(128)]
        public string? IntegrityHash { get; set; }

        /// <summary>
        /// Monotonically increasing sequential index in the tamper-evident data audit ledger.
        /// </summary>
        public long SequenceNumber { get; set; }

        /// <summary>
        /// SHA-256 hash of the immediately preceding data ledger block.
        /// </summary>
        [MaxLength(64)]
        public string? PreviousHash { get; set; }

        /// <summary>
        /// SHA-256 cryptographic seal of this data ledger block linked to PreviousHash.
        /// </summary>
        [MaxLength(64)]
        public string? Hash { get; set; }
    }
}
