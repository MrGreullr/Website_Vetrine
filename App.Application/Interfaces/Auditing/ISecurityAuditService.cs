using App.Application.Common.Models;
using App.Application.DTOs.Auditing;

namespace App.Application.Interfaces.Auditing
{
    /// <summary>
    /// Service for logging and verifying security-relevant events in a tamper-evident ledger.
    /// </summary>
    public interface ISecurityAuditService
    {
        /// <summary>
        /// Log a login attempt.
        /// </summary>
        Task LogLoginAsync(Guid? userId, string email, bool success, string? failureReason = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Log a logout event.
        /// </summary>
        Task LogLogoutAsync(Guid? userId, string email, CancellationToken cancellationToken = default);

        /// <summary>
        /// Log a password change event.
        /// </summary>
        Task LogPasswordChangeAsync(Guid userId, string email, bool success, CancellationToken cancellationToken = default);

        /// <summary>
        /// Log a permission grant or revocation.
        /// </summary>
        Task LogPermissionChangeAsync(Guid grantorId, Guid targetUserId, string permission, bool granted, CancellationToken cancellationToken = default);

        /// <summary>
        /// Log a data export event.
        /// </summary>
        Task LogDataExportAsync(Guid userId, string entityType, int recordCount, CancellationToken cancellationToken = default);

        /// <summary>
        /// Log a generic security event (with optional source IP and user agent overrides for remote session termination).
        /// </summary>
        Task LogSecurityEventAsync(
            string eventType,
            Guid? userId,
            string? userEmail,
            bool success,
            string? details = null,
            CancellationToken cancellationToken = default,
            string? sourceIpOverride = null,
            string? userAgentOverride = null);

        /// <summary>
        /// Query the paginated Security Audit Ledger.
        /// </summary>
        Task<PagedResult<SecurityLedgerEntryDto>> GetSecurityLedgerAsync(SecurityLedgerFilterDto filter, CancellationToken cancellationToken = default);

        /// <summary>
        /// Verify the SHA-256 hash chain across all blocks in the Security Audit Ledger.
        /// </summary>
        Task<SecurityLedgerVerificationDto> VerifyLedgerIntegrityAsync(CancellationToken cancellationToken = default);
    }
}
