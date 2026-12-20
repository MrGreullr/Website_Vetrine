namespace App.Domain.Auditing
{
    /// <summary>
    /// Classification categories for audit events.
    /// Used to distinguish business data changes from security and system events.
    /// </summary>
    public enum AuditCategory
    {
        /// <summary>
        /// Standard business data changes (e.g., CatalogItem, MediaAsset modifications).
        /// </summary>
        DataChange = 0,

        /// <summary>
        /// Security-relevant events (e.g., role changes, permission grants).
        /// </summary>
        SecurityEvent = 1,

        /// <summary>
        /// System configuration changes (e.g., settings updates).
        /// </summary>
        SystemConfig = 2,

        /// <summary>
        /// Access control events (e.g., login, logout, token refresh).
        /// </summary>
        AccessControl = 3
    }
}
