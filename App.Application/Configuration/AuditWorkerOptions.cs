using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.Configuration
{
    public class AuditWorkerOptions
    {
        public const string SectionName = "AuditWorker";

        public int BatchSize { get; set; } = 500; // Increased default for better throughput
        public int PollIntervalSeconds { get; set; } = 5;

        /// <summary>
        /// Automatic purge retention in days (e.g. 90 for 3 months).
        /// Set to 0 to disable automated background purging.
        /// </summary>
        public int AutoPurgeRetentionDays { get; set; } = 90;
    }
}
