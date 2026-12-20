using System;

namespace App.Application.DTOs.Auditing
{
    /// <summary>
    /// Immutable, cryptographically sealed block in the Security Audit Ledger (ISO/IEC 27001).
    /// </summary>
    public record SecurityLedgerEntryDto(
        Guid Id,
        long SequenceNumber,
        string EventType,
        DateTimeOffset Timestamp,
        Guid? UserId,
        string? UserEmail,
        bool Success,
        string? Details,
        string? SourceIp,
        string? UserAgent,
        string? CorrelationId,
        string? RequestPath,
        string? PreviousHash,
        string? Hash,
        string? EndpointName = null
    );

    /// <summary>
    /// Filter parameters for querying the Security Audit Ledger.
    /// </summary>
    public class SecurityLedgerFilterDto
    {
        public string? EventType { get; set; }
        public Guid? UserId { get; set; }
        public string? UserEmail { get; set; }
        public bool? Success { get; set; }
        public DateTimeOffset? FromDate { get; set; }
        public DateTimeOffset? ToDate { get; set; }
        public string? SearchTerm { get; set; }
        public int PageIndex { get; set; } = 1;
        public int PageSize { get; set; } = 20;
    }

    /// <summary>
    /// Verification result of the cryptographic hash-chain across the Security Audit Ledger.
    /// </summary>
    public record SecurityLedgerVerificationDto(
        bool IsValid,
        long TotalEntries,
        DateTimeOffset VerifiedAt,
        string GenesisHash,
        string? LatestHash,
        long? BrokenSequenceNumber = null,
        Guid? BrokenEntryId = null,
        string? Reason = null,
        string Status = "Verified"
    );

    /// <summary>
    /// Verification result of the cryptographic hash-chain across the Data Audit Ledger.
    /// </summary>
    public record DataLedgerVerificationDto(
        bool IsValid,
        long TotalEntries,
        DateTimeOffset VerifiedAt,
        string GenesisHash,
        string? LatestHash,
        long? BrokenSequenceNumber = null,
        Guid? BrokenEntryId = null,
        string? Reason = null,
        string Status = "Verified"
    );
}
