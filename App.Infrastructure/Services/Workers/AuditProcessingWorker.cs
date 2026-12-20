using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using App.Domain.Entities;
using App.Application.Configuration;
using App.Application.DTOs.Auditing;
using App.Application.Interfaces.Auditing;
using App.Infrastructure.Persistence;
using System.Text.Json;

namespace App.Infrastructure.Services.Workers
{
    /// <summary>
    /// Background worker that polls the AuditOutboxMessage queue and persists
    /// audit trails into the AuditTrail table. Uses database-agnostic EF Core
    /// queries so it works across SQL Server, PostgreSQL, SQLite, and MySQL.
    /// Also manages automated periodic retention purging of old audit logs.
    /// </summary>
    public class AuditProcessingWorker : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AuditProcessingWorker> _logger;
        private readonly int _batchSize;
        private readonly TimeSpan _pollInterval;
        private readonly int _autoPurgeRetentionDays;
        private DateTime _lastAutoPurge = DateTime.MinValue;

        public AuditProcessingWorker(
            IServiceScopeFactory scopeFactory,
            ILogger<AuditProcessingWorker> logger,
            IOptions<AuditWorkerOptions> options)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
            _batchSize = options.Value.BatchSize;
            _pollInterval = TimeSpan.FromSeconds(options.Value.PollIntervalSeconds);
            _autoPurgeRetentionDays = options.Value.AutoPurgeRetentionDays;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation(
                "Audit Processing Worker started. Batch Size: {BatchSize}, Interval: {Interval}s, AutoPurgeRetention: {Retention}d",
                _batchSize, _pollInterval.TotalSeconds, _autoPurgeRetentionDays);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ProcessOutboxMessagesAsync(stoppingToken);

                    // Daily automated retention purge to prevent database storage exhaustion
                    if (_autoPurgeRetentionDays > 0 && (DateTime.UtcNow - _lastAutoPurge).TotalHours >= 24)
                    {
                        await CheckAndAutoPurgeAsync(stoppingToken);
                        _lastAutoPurge = DateTime.UtcNow;
                    }
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "A fatal error occurred while processing the audit outbox queue.");
                }

                try
                {
                    await Task.Delay(_pollInterval, stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }
        }

        private async Task CheckAndAutoPurgeAsync(CancellationToken stoppingToken)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var auditService = scope.ServiceProvider.GetService<IAuditService>();
                if (auditService != null)
                {
                    var result = await auditService.PurgeAuditsAsync(new PurgeAuditsRequest
                    {
                        RetentionDays = _autoPurgeRetentionDays
                    }, stoppingToken);

                    if (result.DeletedCount > 0)
                    {
                        _logger.LogInformation(
                            "Automatic audit purge completed: {DeletedCount} entries purged (Retention: {Days} days)",
                            result.DeletedCount, _autoPurgeRetentionDays);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to execute automatic audit purge in background worker");
            }
        }

        private async Task ProcessOutboxMessagesAsync(CancellationToken stoppingToken)
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            var strategy = context.Database.CreateExecutionStrategy();

            await strategy.ExecuteAsync(async () =>
            {
                await using var transaction = await context.Database
                    .BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted, stoppingToken);

                var now = DateTime.UtcNow;
                List<AuditOutboxMessage> messages;

                if (context.Database.IsSqlServer())
                {
                    // SQL Server: UPDLOCK locks rows for update; READPAST skips rows locked by concurrent instances; ROWLOCK ensures row granularity
                    messages = await context.Set<AuditOutboxMessage>()
                        .FromSqlInterpolated($"SELECT TOP ({_batchSize}) * FROM AuditOutboxMessages WITH (UPDLOCK, READPAST, ROWLOCK) WHERE ProcessedOn IS NULL AND (NextRetryAt IS NULL OR NextRetryAt <= {now}) ORDER BY OccurredOn")
                        .ToListAsync(stoppingToken);
                }
                else if (context.Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true)
                {
                    // PostgreSQL: FOR UPDATE SKIP LOCKED ensures multi-instance concurrency safety
                    messages = await context.Set<AuditOutboxMessage>()
                        .FromSqlInterpolated($"SELECT * FROM \"AuditOutboxMessages\" WHERE \"ProcessedOn\" IS NULL AND (\"NextRetryAt\" IS NULL OR \"NextRetryAt\" <= {now}) ORDER BY \"OccurredOn\" LIMIT {_batchSize} FOR UPDATE SKIP LOCKED")
                        .ToListAsync(stoppingToken);
                }
                else
                {
                    // SQLite / InMemory fallback
                    messages = await context.Set<AuditOutboxMessage>()
                        .Where(m => m.ProcessedOn == null)
                        .Where(m => m.NextRetryAt == null || m.NextRetryAt <= now)
                        .OrderBy(m => m.OccurredOn)
                        .Take(_batchSize)
                        .ToListAsync(stoppingToken);
                }

                if (messages.Count == 0)
                {
                    await transaction.CommitAsync(stoppingToken);
                    return;
                }

                var trailsToAdd = new List<AuditTrail>();

                foreach (var message in messages)
                {
                    try
                    {
                        var trail = JsonSerializer.Deserialize<AuditTrail>(message.Payload);
                        if (trail == null)
                        {
                            _logger.LogError(
                                "Audit outbox message {MessageId} deserialized to null",
                                message.Id);
                            message.Error = "Deserialized to null";
                            message.ProcessedOn = DateTime.UtcNow;
                            continue;
                        }

                        if (trail.DateTime.Kind != DateTimeKind.Utc)
                        {
                            trail.DateTime = DateTime.SpecifyKind(trail.DateTime, DateTimeKind.Utc);
                        }
                        if (trail.CreatedAt.Kind != DateTimeKind.Utc)
                        {
                            trail.CreatedAt = DateTime.SpecifyKind(trail.CreatedAt, DateTimeKind.Utc);
                        }
                        if (trail.LastModifiedAt.HasValue && trail.LastModifiedAt.Value.Kind != DateTimeKind.Utc)
                        {
                            trail.LastModifiedAt = DateTime.SpecifyKind(trail.LastModifiedAt.Value, DateTimeKind.Utc);
                        }

                        trailsToAdd.Add(trail);
                        context.Set<AuditOutboxMessage>().Remove(message);
                    }
                    catch (JsonException ex)
                    {
                        _logger.LogError(ex,
                            "Failed to deserialize audit outbox message {MessageId}. Retry: {RetryCount}",
                            message.Id, message.RetryCount);

                        message.RetryCount++;
                        message.Error = "Deserialization failed: " + ex.Message;

                        if (message.RetryCount >= 3)
                        {
                            message.ProcessedOn = DateTime.UtcNow;
                        }
                        else
                        {
                            message.NextRetryAt = DateTime.UtcNow
                                .AddMinutes(Math.Pow(5, message.RetryCount - 1));
                        }
                    }
                }

                if (trailsToAdd.Any())
                {
                    var auditService = scope.ServiceProvider.GetService<IAuditService>();
                    if (auditService != null)
                    {
                        await auditService.SealAuditTrailsAsync(trailsToAdd, stoppingToken);
                    }

                    await context.Set<AuditTrail>().AddRangeAsync(trailsToAdd, stoppingToken);
                }

                await context.SaveChangesAsync(stoppingToken);
                await transaction.CommitAsync(stoppingToken);
            });
        }
    }
}
