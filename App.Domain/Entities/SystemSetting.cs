using System;
using App.Domain.Auditing;

namespace App.Domain.Entities
{
    [Auditable(DisplayName = "System Setting", Category = AuditCategory.SystemConfig)]
    public class SystemSetting : BaseEntity
    {
        public string Key { get; set; } = string.Empty;
        public string? Value { get; set; } = string.Empty;
        public string? Description { get; set; } = string.Empty;
    }
}
