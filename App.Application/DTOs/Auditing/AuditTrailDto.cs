using System;

namespace App.Application.DTOs.Auditing
{
    public class AuditTrailDto
    {
        public Guid Id { get; set; }
        public string TableName { get; set; } = string.Empty;
        public string? PrimaryKey { get; set; }
        public string Action { get; set; } = string.Empty;
        public string? OldValues { get; set; }
        public string? NewValues { get; set; }
        public string? AffectedColumns { get; set; }
        public string RecordDisplayName { get; set; } = string.Empty;
        public string? UserId { get; set; }
        public string? UserEmail { get; set; }
        public string UserName { get; set; } = string.Empty;

        /// <summary>
        /// UTC timestamp with explicit offset for standards compliance.
        /// </summary>
        public DateTimeOffset Timestamp { get; set; }

        /// <summary>
        /// Correlation ID that groups all audit events from the same request.
        /// </summary>
        public string? CorrelationId { get; set; }

        /// <summary>
        /// The API endpoint or request path that triggered the change.
        /// </summary>
        public string? RequestPath { get; set; }

        /// <summary>
        /// Source IP address of the client.
        /// </summary>
        public string? SourceIp { get; set; }

        /// <summary>
        /// User-Agent header of the client.
        /// </summary>
        public string? UserAgent { get; set; }

        /// <summary>
        /// Monotonic sequential index in the cryptographic data audit ledger.
        /// </summary>
        public long SequenceNumber { get; set; }

        /// <summary>
        /// SHA-256 hash of the immediately preceding ledger block.
        /// </summary>
        public string? PreviousHash { get; set; }

        /// <summary>
        /// SHA-256 hash seal for this data audit record.
        /// </summary>
        public string? Hash { get; set; }

        /// <summary>
        /// Short endpoint display label derived from RequestPath.
        /// </summary>
        public string? EndpointName { get; set; }
    }
}
