using System;
using System.ComponentModel.DataAnnotations;

namespace App.Domain.Entities
{
    /// <summary>
    /// Dedicated audit log for security-relevant events (login, logout, permission changes, etc.).
    /// Separate from AuditTrail to keep security queries fast and focused.
    /// </summary>
    public class SecurityAuditLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        /// <summary>
        /// Type of security event (Login, Logout, PermissionGranted, PermissionRevoked, etc.)
        /// </summary>
        [Required, MaxLength(100)]
        public string EventType { get; set; } = string.Empty;

        /// <summary>
        /// UTC timestamp with explicit offset.
        /// </summary>
        public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;

        /// <summary>
        /// User ID associated with the event.
        /// </summary>
        public Guid? UserId { get; set; }

        /// <summary>
        /// Email of the user associated with the event.
        /// </summary>
        [MaxLength(256)]
        public string? UserEmail { get; set; }

        /// <summary>
        /// Whether the event succeeded (e.g., login successful vs failed).
        /// </summary>
        public bool Success { get; set; }

        /// <summary>
        /// Additional details about the event (e.g., failure reason, permission name).
        /// </summary>
        public string? Details { get; set; }

        /// <summary>
        /// Source IP address of the client.
        /// </summary>
        [MaxLength(50)]
        public string? SourceIp { get; set; }

        /// <summary>
        /// User-Agent header of the client.
        /// </summary>
        [MaxLength(500)]
        public string? UserAgent { get; set; }

        /// <summary>
        /// Correlation ID that groups related events.
        /// </summary>
        [MaxLength(100)]
        public string? CorrelationId { get; set; }

        /// <summary>
        /// The API endpoint or request path that triggered the event.
        /// </summary>
        [MaxLength(500)]
        public string? RequestPath { get; set; }

        /// <summary>
        /// Monotonically increasing sequential index in the tamper-evident security audit ledger.
        /// </summary>
        public long SequenceNumber { get; set; }

        /// <summary>
        /// SHA-256 hash of the immediately preceding ledger block for tamper-evident verification.
        /// </summary>
        [MaxLength(64)]
        public string? PreviousHash { get; set; }

        /// <summary>
        /// SHA-256 cryptographic hash of this ledger block payload linked to PreviousHash.
        /// </summary>
        [MaxLength(64)]
        public string? Hash { get; set; }
    }
}
