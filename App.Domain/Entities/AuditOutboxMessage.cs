using System;

namespace App.Domain.Entities
{
    public class AuditOutboxMessage
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Payload { get; set; } = string.Empty;
        public DateTime OccurredOn { get; set; } = DateTime.UtcNow;
        public DateTime? ProcessedOn { get; set; }
        public string? Error { get; set; }

        // Added for Retry / Dead-Letter Logic
        public int RetryCount { get; set; } = 0;
        public DateTime? NextRetryAt { get; set; }
    }
}