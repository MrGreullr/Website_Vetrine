using App.Domain.Auditing;
using App.Domain.Constants;
using App.Domain.Entities;
using App.Domain.Enums;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Text.Json;

namespace App.Infrastructure.Persistence.Auditing
{
    public class AuditEntry
    {
        public AuditEntry(EntityEntry entry)
        {
            Entry = entry;
        }

        public EntityEntry Entry { get; }
        public Guid? UserId { get; set; }
        public string TableName { get; set; } = string.Empty;
        public AuditType AuditType { get; set; }
        public AuditCategory Category { get; set; } = AuditCategory.DataChange;

        // Correlation / request context
        public string? CorrelationId { get; set; }
        public string? RequestPath { get; set; }
        public string? SourceIp { get; set; }
        public string? UserAgent { get; set; }

        public Dictionary<string, object?> KeyValues { get; } = new();
        public Dictionary<string, object?> OldValues { get; } = new();
        public Dictionary<string, object?> NewValues { get; } = new();
        public List<string> ChangedColumns { get; } = new();

        public bool HasChanges => OldValues.Count > 0 || NewValues.Count > 0 || KeyValues.Count > 0;

        public AuditTrail ToAudit()
        {
            // Store as a simple string if it's a single key, preventing the JSON query bug.
            string primaryKeyStr = KeyValues.Count == 1
                ? KeyValues.Values.First()?.ToString() ?? string.Empty
                : JsonSerializer.Serialize(KeyValues);

            var sanitizedOld = Sanitize(OldValues);
            var sanitizedNew = Sanitize(NewValues);
            var sanitizedColumns = ChangedColumns
                .Where(c => !AuditConstants.SensitiveFields.Contains(c))
                .ToList();

            var now = DateTimeOffset.UtcNow;

            return new AuditTrail
            {
                UserId = UserId,
                AuditType = AuditType,
                Category = Category,
                TableName = TableName,
                DateTime = now.UtcDateTime,
                Timestamp = now,
                PrimaryKey = primaryKeyStr,
                OldValues = sanitizedOld,
                NewValues = sanitizedNew,
                AffectedColumns = sanitizedColumns.Count == 0 ? null : JsonSerializer.Serialize(sanitizedColumns),
                CorrelationId = CorrelationId,
                RequestPath = RequestPath,
                SourceIp = SourceIp,
                UserAgent = UserAgent
            };
        }

        private static string? Sanitize(Dictionary<string, object?> values)
        {
            if (values.Count == 0) return null;

            var clone = new Dictionary<string, object?>(values);
            foreach (var key in clone.Keys.ToList())
            {
                if (AuditConstants.SensitiveFields.Contains(key))
                    clone[key] = "[REDACTED]";
            }

            return JsonSerializer.Serialize(clone);
        }
    }
}
