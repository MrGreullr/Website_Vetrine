namespace App.Domain.Auditing
{
    /// <summary>
    /// Marks a property as excluded from audit logging.
    /// Properties decorated with this attribute are ignored by the audit interceptor.
    /// </summary>
    [AttributeUsage(AttributeTargets.Property, Inherited = true)]
    public class NotAuditableAttribute : Attribute
    {
    }
}
