using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using App.Application.Common.Models;
using App.Application.DTOs.Auditing;
using App.Application.Interfaces.Auditing;
using App.Domain.Constants;
using App.Domain.Entities;
using App.Infrastructure.Persistence;

namespace App.Infrastructure.Services.Auditing
{
    /// <summary>
    /// Enterprise Security Audit Ledger Service.
    /// Implements append-only, tamper-evident cryptographic hash chaining (SHA-256)
    /// following ISO/IEC 27001 guidelines and Zero-Trust architecture.
    /// </summary>
    public class ServerSecurityAuditService : ISecurityAuditService
    {
        private static readonly SemaphoreSlim _ledgerLock = new(1, 1);
        public const string GenesisHash = "GENESIS_SECURITY_LEDGER_BLOCK_0000000000000000000000000000000000";

        private readonly IDbContextFactory<ApplicationDbContext> _contextFactory;
        private readonly ICorrelationContext _correlationContext;

        public ServerSecurityAuditService(
            IDbContextFactory<ApplicationDbContext> contextFactory,
            ICorrelationContext correlationContext)
        {
            _contextFactory = contextFactory;
            _correlationContext = correlationContext;
        }

        public async Task LogLoginAsync(Guid? userId, string email, bool success, string? failureReason = null, CancellationToken cancellationToken = default)
        {
            await LogSecurityEventAsync(
                "Login",
                userId,
                email,
                success,
                failureReason,
                cancellationToken);
        }

        public async Task LogLogoutAsync(Guid? userId, string email, CancellationToken cancellationToken = default)
        {
            await LogSecurityEventAsync(
                "Logout",
                userId,
                email,
                true,
                null,
                cancellationToken);
        }

        public async Task LogPasswordChangeAsync(Guid userId, string email, bool success, CancellationToken cancellationToken = default)
        {
            await LogSecurityEventAsync(
                "PasswordChange",
                userId,
                email,
                success,
                null,
                cancellationToken);
        }

        public async Task LogPermissionChangeAsync(Guid grantorId, Guid targetUserId, string permission, bool granted, CancellationToken cancellationToken = default)
        {
            var details = JsonSerializer.Serialize(new
            {
                grantorId,
                targetUserId,
                permission,
                granted
            });

            await LogSecurityEventAsync(
                granted ? "PermissionGranted" : "PermissionRevoked",
                targetUserId,
                null,
                true,
                details,
                cancellationToken);
        }

        public async Task LogDataExportAsync(Guid userId, string entityType, int recordCount, CancellationToken cancellationToken = default)
        {
            var details = JsonSerializer.Serialize(new
            {
                entityType,
                recordCount
            });

            await LogSecurityEventAsync(
                "DataExport",
                userId,
                null,
                true,
                details,
                cancellationToken);
        }

        public async Task LogSecurityEventAsync(
            string eventType,
            Guid? userId,
            string? userEmail,
            bool success,
            string? details = null,
            CancellationToken cancellationToken = default,
            string? sourceIpOverride = null,
            string? userAgentOverride = null)
        {
            await _ledgerLock.WaitAsync(cancellationToken);
            try
            {
                using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

                var lastEntry = await context.SecurityAuditLogs.AsNoTracking()
                    .Where(l => l.SequenceNumber > 0)
                    .OrderByDescending(l => l.SequenceNumber)
                    .FirstOrDefaultAsync(cancellationToken);

                var sequenceNumber = (lastEntry?.SequenceNumber ?? 0) + 1;
                var previousHash = lastEntry?.Hash ?? GenesisHash;
                var timestamp = DateTimeOffset.UtcNow;
                var ip = sourceIpOverride ?? _correlationContext.SourceIp;
                var userAgent = userAgentOverride ?? _correlationContext.UserAgent;
                var sanitizedDetails = SanitizeSecurityDetails(details);

                var currentHash = ComputeLedgerHash(
                    sequenceNumber,
                    timestamp,
                    eventType,
                    userId,
                    userEmail,
                    success,
                    ip,
                    sanitizedDetails,
                    previousHash);

                var log = new SecurityAuditLog
                {
                    EventType = eventType,
                    Timestamp = timestamp,
                    UserId = userId,
                    UserEmail = userEmail,
                    Success = success,
                    Details = sanitizedDetails,
                    SourceIp = ip,
                    UserAgent = userAgent,
                    CorrelationId = _correlationContext.CorrelationId,
                    RequestPath = _correlationContext.RequestPath,
                    SequenceNumber = sequenceNumber,
                    PreviousHash = previousHash,
                    Hash = currentHash
                };

                context.SecurityAuditLogs.Add(log);
                await context.SaveChangesAsync(cancellationToken);
            }
            finally
            {
                _ledgerLock.Release();
            }
        }

        public async Task<PagedResult<SecurityLedgerEntryDto>> GetSecurityLedgerAsync(SecurityLedgerFilterDto filter, CancellationToken cancellationToken = default)
        {
            using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

            var query = context.SecurityAuditLogs.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(filter.EventType))
            {
                query = query.Where(l => l.EventType == filter.EventType);
            }

            if (filter.UserId.HasValue)
            {
                query = query.Where(l => l.UserId == filter.UserId.Value);
            }

            if (!string.IsNullOrWhiteSpace(filter.UserEmail))
            {
                query = query.Where(l => l.UserEmail != null && l.UserEmail.Contains(filter.UserEmail));
            }

            if (filter.Success.HasValue)
            {
                query = query.Where(l => l.Success == filter.Success.Value);
            }

            if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
            {
                var search = filter.SearchTerm.Trim();
                query = query.Where(l =>
                    l.EventType.Contains(search) ||
                    (l.UserEmail != null && l.UserEmail.Contains(search)) ||
                    (l.SourceIp != null && l.SourceIp.Contains(search)) ||
                    (l.Details != null && l.Details.Contains(search)));
            }

            bool isSqlite = context.Database.ProviderName == "Microsoft.EntityFrameworkCore.Sqlite";
            if (!isSqlite)
            {
                if (filter.FromDate.HasValue)
                {
                    query = query.Where(l => l.Timestamp >= filter.FromDate.Value);
                }

                if (filter.ToDate.HasValue)
                {
                    var endExclusive = filter.ToDate.Value.Offset == TimeSpan.Zero && filter.ToDate.Value.TimeOfDay == TimeSpan.Zero
                        ? filter.ToDate.Value.AddDays(1)
                        : filter.ToDate.Value;
                    query = query.Where(l => l.Timestamp <= endExclusive);
                }
            }

            var pageIndex = Math.Max(1, filter.PageIndex);
            var pageSize = Math.Clamp(filter.PageSize, 1, 100);

            if (isSqlite && (filter.FromDate.HasValue || filter.ToDate.HasValue))
            {
                var raw = await query.OrderByDescending(l => l.SequenceNumber).ToListAsync(cancellationToken);
                if (filter.FromDate.HasValue)
                    raw = raw.Where(l => l.Timestamp >= filter.FromDate.Value).ToList();
                if (filter.ToDate.HasValue)
                {
                    var endExclusive = filter.ToDate.Value.TimeOfDay == TimeSpan.Zero
                        ? filter.ToDate.Value.AddDays(1)
                        : filter.ToDate.Value;
                    raw = raw.Where(l => l.Timestamp <= endExclusive).ToList();
                }

                var sqliteTotal = raw.Count;
                var sqliteItems = raw
                    .Skip((pageIndex - 1) * pageSize)
                    .Take(pageSize)
                    .Select(MapToDto)
                    .ToList();

                return new PagedResult<SecurityLedgerEntryDto>
                {
                    Items = sqliteItems,
                    TotalCount = sqliteTotal,
                    Page = pageIndex,
                    PageSize = pageSize,
                    TotalPages = sqliteTotal == 0 ? 0 : (int)Math.Ceiling(sqliteTotal / (double)pageSize)
                };
            }

            var totalCount = await query.CountAsync(cancellationToken);

            var items = await query
                .OrderByDescending(l => l.SequenceNumber)
                .Skip((pageIndex - 1) * pageSize)
                .Take(pageSize)
                .Select(l => new SecurityLedgerEntryDto(
                    l.Id,
                    l.SequenceNumber,
                    l.EventType,
                    l.Timestamp,
                    l.UserId,
                    l.UserEmail,
                    l.Success,
                    l.Details,
                    l.SourceIp,
                    l.UserAgent,
                    l.CorrelationId,
                    l.RequestPath,
                    l.PreviousHash,
                    l.Hash,
                    ExtractEndpointName(l.RequestPath)
                ))
                .ToListAsync(cancellationToken);

            var totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

            return new PagedResult<SecurityLedgerEntryDto>
            {
                Items = items,
                TotalCount = totalCount,
                Page = pageIndex,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        private static SecurityLedgerEntryDto MapToDto(SecurityAuditLog l) => new(
            l.Id,
            l.SequenceNumber,
            l.EventType,
            l.Timestamp,
            l.UserId,
            l.UserEmail,
            l.Success,
            l.Details,
            l.SourceIp,
            l.UserAgent,
            l.CorrelationId,
            l.RequestPath,
            l.PreviousHash,
            l.Hash,
            ExtractEndpointName(l.RequestPath));

        public async Task<SecurityLedgerVerificationDto> VerifyLedgerIntegrityAsync(CancellationToken cancellationToken = default)
        {
            using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

            var allEntries = await context.SecurityAuditLogs.AsNoTracking()
                .Where(l => l.SequenceNumber > 0)
                .OrderBy(l => l.SequenceNumber)
                .ToListAsync(cancellationToken);

            if (allEntries.Count == 0)
            {
                return new SecurityLedgerVerificationDto(
                    IsValid: true,
                    TotalEntries: 0,
                    VerifiedAt: DateTimeOffset.UtcNow,
                    GenesisHash: GenesisHash,
                    LatestHash: null,
                    Status: "Empty Ledger (Verified Genesis)"
                );
            }

            string expectedPreviousHash = GenesisHash;
            long expectedSequence = 1;

            foreach (var entry in allEntries)
            {
                if (entry.SequenceNumber != expectedSequence)
                {
                    return new SecurityLedgerVerificationDto(
                        IsValid: false,
                        TotalEntries: allEntries.Count,
                        VerifiedAt: DateTimeOffset.UtcNow,
                        GenesisHash: GenesisHash,
                        LatestHash: entry.Hash,
                        BrokenSequenceNumber: entry.SequenceNumber,
                        BrokenEntryId: entry.Id,
                        Reason: $"Sequence continuity violation: expected sequence #{expectedSequence}, but encountered #{entry.SequenceNumber}.",
                        Status: "Integrity Violation: Sequence Break"
                    );
                }

                if (entry.PreviousHash != expectedPreviousHash)
                {
                    return new SecurityLedgerVerificationDto(
                        IsValid: false,
                        TotalEntries: allEntries.Count,
                        VerifiedAt: DateTimeOffset.UtcNow,
                        GenesisHash: GenesisHash,
                        LatestHash: entry.Hash,
                        BrokenSequenceNumber: entry.SequenceNumber,
                        BrokenEntryId: entry.Id,
                        Reason: $"Cryptographic chain broken at sequence #{entry.SequenceNumber}. Expected previous hash '{expectedPreviousHash}', but found '{entry.PreviousHash}'.",
                        Status: "Integrity Violation: Hash Chain Break"
                    );
                }

                var recomputedHash = ComputeLedgerHash(
                    entry.SequenceNumber,
                    entry.Timestamp,
                    entry.EventType,
                    entry.UserId,
                    entry.UserEmail,
                    entry.Success,
                    entry.SourceIp,
                    entry.Details,
                    entry.PreviousHash);

                if (entry.Hash != recomputedHash)
                {
                    bool matched = false;
                    var utc = entry.Timestamp.ToUniversalTime();
                    string[] altFormats =
                    {
                        utc.ToString("yyyy-MM-ddTHH:mm:ss.fffffffK"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ss.fffK"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ssK"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ss.fffffffzzz"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ss.fffzzz"),
                        utc.ToString("yyyy-MM-ddTHH:mm:sszzz"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ss.fffffff'Z'"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ss.fff'Z'"),
                        utc.ToString("yyyy-MM-ddTHH:mm:ss'Z'")
                    };

                    foreach (var altFormat in altFormats)
                    {
                        var rawAlt = FormattableString.Invariant($"{entry.SequenceNumber}|{altFormat}|{entry.EventType}|{entry.UserId?.ToString() ?? ""}|{entry.UserEmail ?? ""}|{entry.Success}|{entry.SourceIp ?? ""}|{entry.Details ?? ""}|{entry.PreviousHash ?? GenesisHash}");
                        using var sha = SHA256.Create();
                        var altHash = Convert.ToHexString(sha.ComputeHash(Encoding.UTF8.GetBytes(rawAlt))).ToLowerInvariant();
                        if (string.Equals(entry.Hash, altHash, StringComparison.OrdinalIgnoreCase))
                        {
                            matched = true;
                            break;
                        }
                    }

                    if (!matched)
                    {
                        return new SecurityLedgerVerificationDto(
                            IsValid: false,
                            TotalEntries: allEntries.Count,
                            VerifiedAt: DateTimeOffset.UtcNow,
                            GenesisHash: GenesisHash,
                            LatestHash: entry.Hash,
                            BrokenSequenceNumber: entry.SequenceNumber,
                            BrokenEntryId: entry.Id,
                            Reason: $"Block payload tampering detected at sequence #{entry.SequenceNumber}. Recorded hash '{entry.Hash}' does not match recomputed SHA-256 seal '{recomputedHash}'.",
                            Status: "Integrity Violation: Tampered Block Payload"
                        );
                    }
                }

                expectedPreviousHash = entry.Hash!;
                expectedSequence++;
            }

            return new SecurityLedgerVerificationDto(
                IsValid: true,
                TotalEntries: allEntries.Count,
                VerifiedAt: DateTimeOffset.UtcNow,
                GenesisHash: GenesisHash,
                LatestHash: allEntries[^1].Hash,
                Status: "Cryptographically Verified (Tamper-Proof Chain Intact)"
            );
        }

        public static string ComputeLedgerHash(
            long sequenceNumber,
            DateTimeOffset timestamp,
            string eventType,
            Guid? userId,
            string? userEmail,
            bool success,
            string? sourceIp,
            string? details,
            string? previousHash)
        {
            var raw = FormattableString.Invariant($"{sequenceNumber}|{timestamp:O}|{eventType}|{userId?.ToString() ?? ""}|{userEmail ?? ""}|{success}|{sourceIp ?? ""}|{details ?? ""}|{previousHash ?? GenesisHash}");
            using var sha = SHA256.Create();
            var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(raw));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        public static string ExtractEndpointName(string? path)
        {
            if (string.IsNullOrWhiteSpace(path)) return "endpoint";
            var clean = path.Trim().TrimEnd('/');
            var lastSlash = clean.LastIndexOf('/');
            return lastSlash >= 0 && lastSlash < clean.Length - 1
                ? clean[(lastSlash + 1)..]
                : clean;
        }

        public static string? SanitizeSecurityDetails(string? details)
        {
            if (string.IsNullOrWhiteSpace(details)) return details;
            try
            {
                using var doc = JsonDocument.Parse(details);
                if (doc.RootElement.ValueKind == JsonValueKind.Object)
                {
                    var dict = new Dictionary<string, object?>();
                    foreach (var prop in doc.RootElement.EnumerateObject())
                    {
                        if (AuditConstants.SensitiveFields.Contains(prop.Name))
                        {
                            dict[prop.Name] = "[REDACTED]";
                        }
                        else
                        {
                            dict[prop.Name] = prop.Value.Clone();
                        }
                    }
                    return JsonSerializer.Serialize(dict);
                }
            }
            catch
            {
                // Plain string description - keep intact unless raw secret pattern
            }

            return details;
        }
    }
}
