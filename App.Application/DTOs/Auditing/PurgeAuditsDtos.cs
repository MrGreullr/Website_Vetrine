using System;

namespace App.Application.DTOs.Auditing
{
    public class PurgeAuditsRequest
    {
        /// <summary>
        /// Retention period in days (e.g., 0 for all, 1 for >24h, 7 for >7d, 30 for 1 month, 60 for 2 months, 90 for 3 months).
        /// Used if CutoffDateUtc is not explicitly provided.
        /// </summary>
        public int? RetentionDays { get; set; }

        /// <summary>
        /// Explicit cutoff date in UTC. All audit trails up to this timestamp will be purged.
        /// </summary>
        public DateTime? CutoffDateUtc { get; set; }
    }

    public class PurgeAuditsPreviewDto
    {
        public int AuditTrailsCount { get; set; }
        public int TotalAuditsInDb { get; set; }
        public DateTime CutoffDateUtc { get; set; }
        public int RetentionDays { get; set; }
    }

    public class PurgeAuditsResultDto
    {
        public int DeletedCount { get; set; }
        public DateTime CutoffDateUtc { get; set; }
        public string Message { get; set; } = string.Empty;
    }
}
