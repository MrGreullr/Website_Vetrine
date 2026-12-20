namespace App.Application.Interfaces.Auditing
{
    /// <summary>
    /// Provides correlation context for the current request or background job.
    /// All audit events within the same scope share the same CorrelationId.
    /// </summary>
    public interface ICorrelationContext
    {
        /// <summary>
        /// Unique identifier that groups all operations within a single request or job.
        /// </summary>
        string CorrelationId { get; }

        /// <summary>
        /// The API endpoint or request path that triggered the operation.
        /// </summary>
        string? RequestPath { get; }

        /// <summary>
        /// Source IP address of the client.
        /// </summary>
        string? SourceIp { get; }

        /// <summary>
        /// User-Agent header of the client.
        /// </summary>
        string? UserAgent { get; }
    }
}
