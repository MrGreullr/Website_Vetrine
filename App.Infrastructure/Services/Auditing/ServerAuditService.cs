using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using App.Application.Common.Models;
using App.Application.DTOs.Auditing;
using App.Application.Interfaces.Auditing;
using App.Domain.Auditing;
using App.Domain.Constants;
using App.Domain.Entities;
using App.Domain.Enums;
using App.Infrastructure.Persistence;

namespace App.Infrastructure.Services.Auditing
{
    /// <summary>
    /// Service for querying, sealing, purging, and verifying the platform's data audit trail ledger.
    /// Implements append-only, tamper-evident cryptographic hash chaining (SHA-256)
    /// following ISO/IEC 27001 guidelines with retention-purge anchor support.
    /// </summary>
    public class ServerAuditService : IAuditService
    {
        private static readonly SemaphoreSlim _dataLedgerLock = new(1, 1);
        public const string GenesisHash = "GENESIS_DATA_AUDIT_LEDGER_BLOCK_00000000000000000000000000000000";

        private readonly IDbContextFactory<ApplicationDbContext> _contextFactory;
        private readonly IMemoryCache _cache;
        private readonly ILogger<ServerAuditService> _logger;

        private const string TablesCacheKey = "Audit_AuditableTables_Cache";
        private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(10);

        private static readonly string[] SensitiveFields = AuditConstants.SensitiveFields.ToArray();

        private static readonly string[] NameCandidates = {
            "OriginalFileName", "FileName", "Name", "Title", "DisplayName", "FullName", "Email", "UserName", "Code"
        };

        public ServerAuditService(IDbContextFactory<ApplicationDbContext> contextFactory, IMemoryCache cache, ILogger<ServerAuditService> logger)
        {
            _contextFactory = contextFactory;
            _cache = cache;
            _logger = logger;
        }

        public async Task<Dictionary<string, string>> GetAuditableTablesAsync(CancellationToken cancellationToken = default)
        {
            return await _cache.GetOrCreateAsync(TablesCacheKey, async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = CacheDuration;

                using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

                // Whitelist: only entities decorated with [Auditable]
                var tables = context.Model.GetEntityTypes()
                    .Where(e => e.ClrType.GetCustomAttribute<AuditableAttribute>() != null)
                    .Select(e => new
                    {
                        Key = e.Name.Split('.').Last(),
                        Value = e.ClrType.GetCustomAttribute<AuditableAttribute>()?.DisplayName ?? e.Name.Split('.').Last()
                    })
                    .ToDictionary(x => x.Key, x => x.Value);

                return tables;
            }) ?? new Dictionary<string, string>();
        }

        private static string FormatTableName(string tableName)
        {
            var cleanName = tableName.Split('.').Last();
            var result = System.Text.RegularExpressions.Regex.Replace(cleanName, "([a-z])([A-Z])", "$1 $2");
            return result.Replace("AspNet", "System ");
        }

        public async Task<List<AuditTrailDto>> GetEntityHistoryAsync(string tableName, string primaryKey, CancellationToken cancellationToken = default)
        {
            var pagedResult = await GetSystemAuditsAsync(new AuditFilterDto
            {
                TableName = tableName,
                PrimaryKey = primaryKey,
                PageSize = 500
            }, cancellationToken);

            return pagedResult.Items.ToList();
        }

        private async Task FlushPendingOutboxAsync(ApplicationDbContext context, CancellationToken cancellationToken)
        {
            try
            {
                var pending = await context.AuditOutboxMessages
                    .Where(m => m.ProcessedOn == null)
                    .OrderBy(m => m.OccurredOn)
                    .Take(200)
                    .ToListAsync(cancellationToken);

                if (pending.Count == 0) return;

                var trailsToAdd = new List<AuditTrail>();
                foreach (var msg in pending)
                {
                    try
                    {
                        var trail = JsonSerializer.Deserialize<AuditTrail>(msg.Payload);
                        if (trail != null)
                        {
                            if (trail.DateTime.Kind != DateTimeKind.Utc)
                                trail.DateTime = DateTime.SpecifyKind(trail.DateTime, DateTimeKind.Utc);
                            if (trail.CreatedAt.Kind != DateTimeKind.Utc)
                                trail.CreatedAt = DateTime.SpecifyKind(trail.CreatedAt, DateTimeKind.Utc);
                            if (trail.LastModifiedAt.HasValue && trail.LastModifiedAt.Value.Kind != DateTimeKind.Utc)
                                trail.LastModifiedAt = DateTime.SpecifyKind(trail.LastModifiedAt.Value, DateTimeKind.Utc);

                            trailsToAdd.Add(trail);
                            context.AuditOutboxMessages.Remove(msg);
                        }
                        else
                        {
                            msg.ProcessedOn = DateTime.UtcNow;
                            msg.Error = "Deserialized to null";
                        }
                    }
                    catch (Exception ex)
                    {
                        msg.RetryCount++;
                        msg.Error = ex.Message;
                        if (msg.RetryCount >= 3) msg.ProcessedOn = DateTime.UtcNow;
                    }
                }

                if (trailsToAdd.Count > 0)
                {
                    await SealAuditTrailsCoreAsync(context, trailsToAdd, cancellationToken);
                    await context.AuditTrails.AddRangeAsync(trailsToAdd, cancellationToken);
                }

                await context.SaveChangesAsync(cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to flush pending outbox messages during audit retrieval.");
            }
        }

        public async Task<PagedResult<AuditTrailDto>> GetSystemAuditsAsync(AuditFilterDto filter, CancellationToken cancellationToken = default)
        {
            using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

            // Flush any pending outbox items so the latest changes appear in queries with SHA-256 seals
            await FlushPendingOutboxAsync(context, cancellationToken);

            var query = context.AuditTrails.AsNoTracking().AsQueryable();

            if (!string.IsNullOrEmpty(filter.TableName)) query = query.Where(a => a.TableName == filter.TableName);
            if (!string.IsNullOrEmpty(filter.PrimaryKey)) query = query.Where(a => a.PrimaryKey == filter.PrimaryKey);
            if (!string.IsNullOrEmpty(filter.Action) && Enum.TryParse<AuditType>(filter.Action, true, out var auditType)) query = query.Where(a => a.AuditType == auditType);
            if (filter.StartDate.HasValue)
            {
                var startUtc = EnsureUtc(filter.StartDate.Value);
                query = query.Where(a => a.DateTime >= startUtc);
            }
            if (filter.EndDate.HasValue)
            {
                var endUtc = EnsureUtc(filter.EndDate.Value.Date.AddDays(1));
                query = query.Where(a => a.DateTime < endUtc);
            }

            int totalCount;
            if (!string.IsNullOrEmpty(filter.UserEmail))
            {
                var countJoin = from a in query
                                join u in context.Users.AsNoTracking() on a.UserId equals u.Id into userGroup
                                from user in userGroup.DefaultIfEmpty()
                                where user != null && user.Email != null && user.Email.Contains(filter.UserEmail)
                                select a;
                totalCount = await countJoin.CountAsync(cancellationToken);
            }
            else
            {
                totalCount = await query.CountAsync(cancellationToken);
            }

            var joinedQuery = from a in query
                              join u in context.Users.AsNoTracking() on a.UserId equals u.Id into userGroup
                              from user in userGroup.DefaultIfEmpty()
                              select new { Audit = a, User = user };

            if (!string.IsNullOrEmpty(filter.UserEmail))
                joinedQuery = joinedQuery.Where(x => x.User != null && x.User.Email != null && x.User.Email.Contains(filter.UserEmail));

            int pageSize = filter.PageSize > 0 ? Math.Min(filter.PageSize, 100) : 50;
            int pageNumber = filter.PageNumber > 0 ? filter.PageNumber : 1;

            var results = await joinedQuery
                .OrderByDescending(x => x.Audit.SequenceNumber > 0 ? x.Audit.SequenceNumber : 0)
                .ThenByDescending(x => x.Audit.DateTime)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

            var mappedItems = results.Select(x =>
            {
                string displayName = x.User?.Email ?? (x.Audit.UserId != null && x.Audit.UserId != Guid.Empty ? $"User ({x.Audit.UserId.ToString()!.Substring(0, 8)})" : "System");
                var (sanitizedOld, sanitizedNew, recordName) = ProcessPayloads(x.Audit.OldValues, x.Audit.NewValues, x.Audit.Id);

                return new AuditTrailDto
                {
                    Id = x.Audit.Id,
                    TableName = FormatTableName(x.Audit.TableName),
                    PrimaryKey = x.Audit.PrimaryKey,
                    Action = x.Audit.AuditType.ToString(),
                    OldValues = sanitizedOld,
                    NewValues = sanitizedNew,
                    AffectedColumns = x.Audit.AffectedColumns,
                    RecordDisplayName = recordName,
                    UserId = x.Audit.UserId?.ToString(),
                    UserEmail = x.User?.Email,
                    UserName = displayName,
                    Timestamp = x.Audit.Timestamp,
                    CorrelationId = x.Audit.CorrelationId,
                    RequestPath = x.Audit.RequestPath,
                    SourceIp = x.Audit.SourceIp,
                    UserAgent = x.Audit.UserAgent,
                    SequenceNumber = x.Audit.SequenceNumber,
                    PreviousHash = x.Audit.PreviousHash,
                    Hash = x.Audit.Hash,
                    EndpointName = ExtractEndpointName(x.Audit.RequestPath)
                };
            }).ToList();

            int totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

            return new PagedResult<AuditTrailDto>
            {
                Items = mappedItems,
                TotalCount = totalCount,
                Page = pageNumber,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        public async Task SealAuditTrailsAsync(IEnumerable<AuditTrail> trails, CancellationToken cancellationToken = default)
        {
            var trailList = trails.ToList();
            if (trailList.Count == 0) return;

            await SealAuditTrailsCoreAsync(null, trailList, cancellationToken);
        }

        private async Task SealAuditTrailsCoreAsync(
            ApplicationDbContext? existingContext,
            List<AuditTrail> trailList,
            CancellationToken cancellationToken)
        {
            await _dataLedgerLock.WaitAsync(cancellationToken);
            try
            {
                ApplicationDbContext? ownedContext = null;
                try
                {
                    var context = existingContext ?? (ownedContext = await _contextFactory.CreateDbContextAsync(cancellationToken));

                    var lastEntry = await context.AuditTrails.AsNoTracking()
                        .Where(t => t.SequenceNumber > 0)
                        .OrderByDescending(t => t.SequenceNumber)
                        .FirstOrDefaultAsync(cancellationToken);

                    long nextSeq = lastEntry?.SequenceNumber ?? 0;
                    string prevHash = lastEntry?.Hash ?? GenesisHash;

                    foreach (var trail in trailList)
                    {
                        nextSeq++;
                        trail.SequenceNumber = nextSeq;
                        trail.PreviousHash = prevHash;
                        trail.Hash = ComputeAuditLedgerHash(
                            nextSeq,
                            trail.Timestamp,
                            trail.TableName,
                            trail.AuditType.ToString(),
                            trail.PrimaryKey,
                            trail.OldValues,
                            trail.NewValues,
                            prevHash);
                        prevHash = trail.Hash;
                    }
                }
                finally
                {
                    if (ownedContext != null)
                    {
                        await ownedContext.DisposeAsync();
                    }
                }
            }
            finally
            {
                _dataLedgerLock.Release();
            }
        }

        public async Task<DataLedgerVerificationDto> VerifyDataLedgerIntegrityAsync(CancellationToken cancellationToken = default)
        {
            using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

            // Flush any pending outbox items so the latest ledger entries are sealed and verified
            await FlushPendingOutboxAsync(context, cancellationToken);

            var allEntries = await context.AuditTrails.AsNoTracking()
                .Where(t => t.SequenceNumber > 0)
                .OrderBy(t => t.SequenceNumber)
                .ToListAsync(cancellationToken);

            if (allEntries.Count == 0)
            {
                return new DataLedgerVerificationDto(
                    IsValid: true,
                    TotalEntries: 0,
                    VerifiedAt: DateTimeOffset.UtcNow,
                    GenesisHash: GenesisHash,
                    LatestHash: null,
                    Status: "Empty Data Ledger (Verified Genesis)"
                );
            }

            // Support retention-purged chains cleanly: if earlier entries (#1..#K) were removed via
            // PurgeAuditsAsync, anchor verification to the earliest retained block (#K+1) while still
            // enforcing contiguous sequence increments and SHA-256 payload + link hashes across all retained blocks.
            var firstEntry = allEntries[0];
            bool isPostPurgeAnchored = firstEntry.SequenceNumber > 1 && !string.IsNullOrWhiteSpace(firstEntry.PreviousHash);
            string anchorHash = isPostPurgeAnchored ? firstEntry.PreviousHash! : GenesisHash;
            string expectedPreviousHash = anchorHash;
            long expectedSequence = isPostPurgeAnchored ? firstEntry.SequenceNumber : 1;

            foreach (var entry in allEntries)
            {
                if (entry.SequenceNumber != expectedSequence)
                {
                    return new DataLedgerVerificationDto(
                        IsValid: false,
                        TotalEntries: allEntries.Count,
                        VerifiedAt: DateTimeOffset.UtcNow,
                        GenesisHash: anchorHash,
                        LatestHash: entry.Hash,
                        BrokenSequenceNumber: entry.SequenceNumber,
                        BrokenEntryId: entry.Id,
                        Reason: $"Data ledger sequence discontinuity detected: expected sequence #{expectedSequence}, found #{entry.SequenceNumber}.",
                        Status: "Integrity Violation: Sequence Break"
                    );
                }

                if (entry.PreviousHash != expectedPreviousHash)
                {
                    return new DataLedgerVerificationDto(
                        IsValid: false,
                        TotalEntries: allEntries.Count,
                        VerifiedAt: DateTimeOffset.UtcNow,
                        GenesisHash: anchorHash,
                        LatestHash: entry.Hash,
                        BrokenSequenceNumber: entry.SequenceNumber,
                        BrokenEntryId: entry.Id,
                        Reason: $"Data ledger cryptographic chain broken at sequence #{entry.SequenceNumber}. Expected previous hash '{expectedPreviousHash}', found '{entry.PreviousHash}'.",
                        Status: "Integrity Violation: Hash Chain Break"
                    );
                }

                var recomputedHash = ComputeAuditLedgerHash(
                    entry.SequenceNumber,
                    entry.Timestamp,
                    entry.TableName,
                    entry.AuditType.ToString(),
                    entry.PrimaryKey,
                    entry.OldValues,
                    entry.NewValues,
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
                        var rawAlt = FormattableString.Invariant($"{entry.SequenceNumber}|{altFormat}|{entry.TableName}|{entry.AuditType.ToString()}|{entry.PrimaryKey}|{entry.OldValues ?? ""}|{entry.NewValues ?? ""}|{entry.PreviousHash ?? GenesisHash}");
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
                        return new DataLedgerVerificationDto(
                            IsValid: false,
                            TotalEntries: allEntries.Count,
                            VerifiedAt: DateTimeOffset.UtcNow,
                            GenesisHash: anchorHash,
                            LatestHash: entry.Hash,
                            BrokenSequenceNumber: entry.SequenceNumber,
                            BrokenEntryId: entry.Id,
                            Reason: $"Data ledger block payload tampering detected at sequence #{entry.SequenceNumber}. Recorded hash '{entry.Hash}' does not match recomputed SHA-256 seal.",
                            Status: "Integrity Violation: Tampered Block Payload"
                        );
                    }
                }

                expectedPreviousHash = entry.Hash!;
                expectedSequence++;
            }

            return new DataLedgerVerificationDto(
                IsValid: true,
                TotalEntries: allEntries.Count,
                VerifiedAt: DateTimeOffset.UtcNow,
                GenesisHash: anchorHash,
                LatestHash: allEntries[^1].Hash,
                Status: isPostPurgeAnchored
                    ? "Cryptographically Verified (Post-Purge Anchor Chain Intact)"
                    : "Cryptographically Verified (Tamper-Proof Data Chain Intact)"
            );
        }

        public static string ComputeAuditLedgerHash(
            long sequenceNumber,
            DateTimeOffset timestamp,
            string tableName,
            string action,
            string primaryKey,
            string? oldValues,
            string? newValues,
            string? previousHash)
        {
            var raw = FormattableString.Invariant($"{sequenceNumber}|{timestamp:O}|{tableName}|{action}|{primaryKey}|{oldValues ?? ""}|{newValues ?? ""}|{previousHash ?? GenesisHash}");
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

        public async Task<PurgeAuditsPreviewDto> GetPurgePreviewAsync(PurgeAuditsRequest request, CancellationToken cancellationToken = default)
        {
            var (cutoffUtc, retentionDays) = ResolveCutoff(request);

            using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

            var totalInDb = await context.AuditTrails
                .AsNoTracking()
                .CountAsync(cancellationToken);

            var auditCount = await context.AuditTrails
                .AsNoTracking()
                .Where(a => a.DateTime <= cutoffUtc)
                .CountAsync(cancellationToken);

            return new PurgeAuditsPreviewDto
            {
                AuditTrailsCount = auditCount,
                TotalAuditsInDb = totalInDb,
                CutoffDateUtc = cutoffUtc,
                RetentionDays = retentionDays
            };
        }

        public async Task<PurgeAuditsResultDto> PurgeAuditsAsync(PurgeAuditsRequest request, CancellationToken cancellationToken = default)
        {
            var (cutoffUtc, _) = ResolveCutoff(request);

            using var context = await _contextFactory.CreateDbContextAsync(cancellationToken);

            int deletedAudits;

            try
            {
                deletedAudits = await context.AuditTrails
                    .Where(a => a.DateTime <= cutoffUtc)
                    .ExecuteDeleteAsync(cancellationToken);
            }
            catch (InvalidOperationException)
            {
                // Fallback for providers that do not support ExecuteDeleteAsync (e.g., InMemory testing)
                var auditsToRemove = await context.AuditTrails
                    .Where(a => a.DateTime <= cutoffUtc)
                    .ToListAsync(cancellationToken);
                context.AuditTrails.RemoveRange(auditsToRemove);

                await context.SaveChangesAsync(cancellationToken);
                deletedAudits = auditsToRemove.Count;
            }

            _logger.LogInformation(
                "Purged {AuditCount} audit trail entries older than or equal to {CutoffUtc:u}",
                deletedAudits, cutoffUtc);

            return new PurgeAuditsResultDto
            {
                DeletedCount = deletedAudits,
                CutoffDateUtc = cutoffUtc,
                Message = $"Successfully purged {deletedAudits} audit log entries."
            };
        }

        private static (DateTime CutoffUtc, int RetentionDays) ResolveCutoff(PurgeAuditsRequest request)
        {
            if (request.CutoffDateUtc.HasValue)
            {
                var rawCutoff = EnsureUtc(request.CutoffDateUtc.Value);
                var cutoff = rawCutoff.TimeOfDay == TimeSpan.Zero
                    ? rawCutoff.Date.AddDays(1).AddTicks(-1)
                    : rawCutoff;

                var days = (int)Math.Max(0, (DateTime.UtcNow - cutoff).TotalDays);
                return (EnsureUtc(cutoff), days);
            }

            if (request.RetentionDays.HasValue)
            {
                var days = Math.Max(0, request.RetentionDays.Value);
                var cutoff = days == 0
                    ? DateTime.UtcNow.AddSeconds(1)
                    : DateTime.UtcNow.AddDays(-days);

                return (EnsureUtc(cutoff), days);
            }

            return (EnsureUtc(DateTime.UtcNow.AddDays(-90)), 90);
        }

        private (string? SanitizedOld, string? SanitizedNew, string RecordName) ProcessPayloads(string? oldJson, string? newJson, Guid auditId)
        {
            try
            {
                Dictionary<string, object>? oldDict = null;
                Dictionary<string, object>? newDict = null;
                string? sanitizedOld = null;
                string? sanitizedNew = null;
                string recordName = "Record";

                if (!string.IsNullOrEmpty(oldJson))
                {
                    oldDict = JsonSerializer.Deserialize<Dictionary<string, object>>(oldJson);
                    if (oldDict != null)
                    {
                        foreach (var key in SensitiveFields)
                        {
                            if (oldDict.ContainsKey(key)) oldDict[key] = "[REDACTED]";
                        }
                        sanitizedOld = JsonSerializer.Serialize(oldDict);
                    }
                }

                if (!string.IsNullOrEmpty(newJson))
                {
                    newDict = JsonSerializer.Deserialize<Dictionary<string, object>>(newJson);
                    if (newDict != null)
                    {
                        foreach (var key in SensitiveFields)
                        {
                            if (newDict.ContainsKey(key)) newDict[key] = "[REDACTED]";
                        }
                        sanitizedNew = JsonSerializer.Serialize(newDict);
                    }
                }

                var sourceDict = newDict ?? oldDict;
                if (sourceDict != null)
                {
                    var nameKey = sourceDict.Keys.FirstOrDefault(k => NameCandidates.Contains(k, StringComparer.OrdinalIgnoreCase));
                    if (nameKey != null) recordName = sourceDict[nameKey]?.ToString() ?? "Record";
                }

                return (sanitizedOld, sanitizedNew, recordName);
            }
            catch (JsonException ex)
            {
                _logger.LogError(ex, "Failed to parse audit JSON payload for Audit ID {AuditId}", auditId);
                return ("{\"__error\":\"Invalid JSON\"}", "{\"__error\":\"Invalid JSON\"}", "Error");
            }
        }

        private static DateTime EnsureUtc(DateTime dt)
        {
            return dt.Kind switch
            {
                DateTimeKind.Utc => dt,
                DateTimeKind.Local => dt.ToUniversalTime(),
                _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc)
            };
        }
    }
}
