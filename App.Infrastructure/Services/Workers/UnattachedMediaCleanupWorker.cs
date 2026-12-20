using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities;

namespace App.Infrastructure.Services.Workers
{
    public class UnattachedMediaCleanupWorker : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<UnattachedMediaCleanupWorker> _logger;
        private static readonly TimeSpan SweepInterval = TimeSpan.FromHours(6);
        private static readonly TimeSpan ExpirationThreshold = TimeSpan.FromHours(24);

        public UnattachedMediaCleanupWorker(
            IServiceProvider serviceProvider,
            ILogger<UnattachedMediaCleanupWorker> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Unattached Media Cleanup Worker starting.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await SweepOrphanedMediaAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred while executing unattached media sweep.");
                }

                await Task.Delay(SweepInterval, stoppingToken);
            }
        }

        private async Task SweepOrphanedMediaAsync(CancellationToken ct)
        {
            using var scope = _serviceProvider.CreateScope();
            var mediaRepo = scope.ServiceProvider.GetRequiredService<IRepository<MediaAsset>>();
            var attachmentRepo = scope.ServiceProvider.GetRequiredService<IRepository<VisitorSubmissionMediaAsset>>();
            var mediaCommandService = scope.ServiceProvider.GetRequiredService<IMediaCommandService>();

            var cutoffTime = DateTime.UtcNow.Subtract(ExpirationThreshold);

            // Find VisitorSubmissions assets created before cutoff that are not attached anywhere
            // Using a correlated subquery (NOT EXISTS) prevents SQL Server 2,100 parameter overflow
            // and eliminates loading tens of thousands of attached IDs into server memory.
            var attachmentsQuery = attachmentRepo.AsQueryable(asNoTracking: true);

            var orphanedAssets = await mediaRepo.AsQueryable(asNoTracking: true)
                .Where(m => m.ModuleContext == "VisitorSubmissions"
                            && m.CreatedAt < cutoffTime
                            && !attachmentsQuery.Any(a => a.MediaAssetId == m.Id))
                .OrderBy(m => m.CreatedAt)
                .Select(m => m.Id)
                .Take(500)
                .ToListAsync(ct);

            if (!orphanedAssets.Any()) return;

            _logger.LogInformation("Found {Count} orphaned media asset(s) older than 24 hours. Cleaning up...", orphanedAssets.Count);

            foreach (var mediaId in orphanedAssets)
            {
                try
                {
                    await mediaCommandService.DeleteFileAsync(mediaId, ct);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to cleanup orphaned media asset {MediaId}.", mediaId);
                }
            }
        }
    }
}