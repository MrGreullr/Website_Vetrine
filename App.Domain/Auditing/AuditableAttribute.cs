namespace App.Domain.Auditing
{
    /// <summary>
    /// Marks a domain entity as eligible for audit logging.
    /// Only entities decorated with this attribute will be tracked by the audit interceptor.
    /// </summary>
    [AttributeUsage(AttributeTargets.Class, Inherited = false)]
    public class AuditableAttribute : Attribute
    {
        /// <summary>
        /// Human-readable display name for the entity (e.g., "Real Estate Project").
        /// </summary>
        public string? DisplayName { get; set; }

        /// <summary>
        /// Classification category for the audit event.
        /// </summary>
        public AuditCategory Category { get; set; } = AuditCategory.DataChange;
    }
}
