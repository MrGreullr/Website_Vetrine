// ==========================================
// 1. SCOPED PROCESSOR (Does the heavy lifting)
// ==========================================
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using App.Infrastructure.Services.Media;
using App.Application.Interfaces.Settings;

namespace App.Infrastructure.Services.Workers
{
    public class MediaProcessor : IMediaProcessor
    {
        private readonly IRepository<MediaAsset> _repository;
        private readonly IStorageProviderResolver _storageResolver;
        private readonly IConfiguration _config;
        private readonly ILogger<MediaProcessor> _logger;
        private readonly ISystemSettingsService? _settingsService;

        public MediaProcessor(
            IRepository<MediaAsset> repository,
            IStorageProviderResolver storageResolver,
            IConfiguration config,
            ILogger<MediaProcessor> logger,
            ISystemSettingsService? settingsService = null)
        {
            _repository = repository;
            _storageResolver = storageResolver;
            _config = config;
            _logger = logger;
            _settingsService = settingsService;
        }

        public async Task ProcessMediaJobAsync(MediaProcessingJob job, CancellationToken ct = default)
        {
            MediaAsset? asset = null;
            string? savedPath = null;

            try
            {
                // Retry fetching in case DB transaction hasn't committed from upload handler
                for (int i = 0; i < 3; i++)
                {
                    asset = await _repository.GetByIdAsync(job.AssetId, ct);
                    if (asset != null) break;
                    await Task.Delay(500, ct);
                }

                if (asset == null)
                {
                    _logger.LogError("Asset {Id} not found.", job.AssetId);
                    return;
                }

                if (!File.Exists(job.TemporaryFilePath))
                {
                    _logger.LogError("Temporary file not found for asset {Id}: {Path}", job.AssetId, job.TemporaryFilePath);
                    asset.Status = MediaProcessingStatus.Failed;
                    asset.ProcessingError = "Temporary upload file not found.";
                    await _repository.SaveChangesAsync(ct);
                    return;
                }

                try
                {
                    long finalSizeBytes;
                    string finalExt = Path.GetExtension(job.OriginalFileName);
                    string? cType = job.ContentType; // Allow null

                    // FIX: Explicitly use the provider assigned to this specific asset at upload time
                    var provider = _storageResolver.GetProvider(asset.ProviderName);

                    using (var fileStream = new FileStream(job.TemporaryFilePath, FileMode.Open, FileAccess.Read))
                    {
                        var imageExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                        {
                            ".jpg", ".jpeg", ".jfif", ".png", ".webp", ".bmp", ".tiff", ".tif"
                        };

                        // Picture detection: match image MIME type or known image extensions, excluding vector SVGs, animated GIFs, and documents
                        bool isPicture = (cType?.StartsWith("image/", StringComparison.OrdinalIgnoreCase) == true || imageExtensions.Contains(finalExt))
                            && !string.Equals(finalExt, ".svg", StringComparison.OrdinalIgnoreCase)
                            && cType?.Contains("svg", StringComparison.OrdinalIgnoreCase) != true
                            && !string.Equals(finalExt, ".gif", StringComparison.OrdinalIgnoreCase)
                            && cType?.Contains("gif", StringComparison.OrdinalIgnoreCase) != true
                            && !string.Equals(finalExt, ".pdf", StringComparison.OrdinalIgnoreCase)
                            && cType?.Contains("pdf", StringComparison.OrdinalIgnoreCase) != true;

                        bool compressConfig = _config.GetValue("MediaSettings:CompressImages", true);
                        if (_settingsService != null)
                        {
                            var compressSetting = await _settingsService.GetValueAsync("MediaSettings:CompressImages");
                            if (!string.IsNullOrWhiteSpace(compressSetting) && bool.TryParse(compressSetting, out var bVal))
                            {
                                compressConfig = bVal;
                            }
                        }
                        bool shouldCompress = compressConfig && isPicture;

                        if (shouldCompress)
                        {
                            int maxWidth = _config.GetValue("MediaSettings:ImageMaxWidth", ImageCompressionHelper.DefaultMaxWidth);
                            int maxHeight = _config.GetValue("MediaSettings:ImageMaxHeight", ImageCompressionHelper.DefaultMaxHeight);
                            int quality = _config.GetValue("MediaSettings:ImageQuality", ImageCompressionHelper.DefaultQuality);

                            if (_settingsService != null)
                            {
                                var wStr = await _settingsService.GetValueAsync("MediaSettings:ImageMaxWidth");
                                if (!string.IsNullOrWhiteSpace(wStr) && int.TryParse(wStr, out var wVal)) maxWidth = wVal;
                                var hStr = await _settingsService.GetValueAsync("MediaSettings:ImageMaxHeight");
                                if (!string.IsNullOrWhiteSpace(hStr) && int.TryParse(hStr, out var hVal)) maxHeight = hVal;
                                var qStr = await _settingsService.GetValueAsync("MediaSettings:ImageQuality");
                                if (!string.IsNullOrWhiteSpace(qStr) && int.TryParse(qStr, out var qVal)) quality = qVal;
                            }

                            // Legacy fallback if only ImageMaxDimension is specified in older configs
                            if (!_config.GetSection("MediaSettings:ImageMaxWidth").Exists() &&
                                !_config.GetSection("MediaSettings:ImageMaxHeight").Exists() &&
                                _config.GetSection("MediaSettings:ImageMaxDimension").Exists())
                            {
                                int legacyDim = _config.GetValue("MediaSettings:ImageMaxDimension", 1920);
                                maxWidth = legacyDim;
                                maxHeight = (int)Math.Round(legacyDim * (1080.0 / 1920.0));
                            }

                            var compressed = await ImageCompressionHelper.ProcessImageAsync(fileStream, maxWidth, maxHeight, quality);

                            await using (compressed.ConfigureAwait(false))
                            {
                                finalExt = ".webp";
                                cType = "image/webp";
                                savedPath = await provider.SaveFileAsync(compressed, $"{asset.Id}{finalExt}", job.ModuleContext);
                                finalSizeBytes = compressed.Length;
                            }
                        }
                        else
                        {
                            savedPath = await provider.SaveFileAsync(fileStream, $"{asset.Id}{finalExt}", job.ModuleContext);
                            finalSizeBytes = fileStream.Length;
                        }
                    }

                    asset.SystemFileName = Path.GetFileName(savedPath);
                    asset.Path = savedPath;
                    asset.Extension = finalExt;
                    asset.SizeBytes = finalSizeBytes;
                    asset.ContentType = cType ?? "application/octet-stream"; // Safe fallback for the DB
                    asset.Status = MediaProcessingStatus.Ready;

                    // Triggers DbUpdateConcurrencyException if deleted by DeleteFileAsync during upload
                    await _repository.SaveChangesAsync(ct);
                    _logger.LogInformation("Processed asset {Id} successfully.", job.AssetId);
                }
                catch (DbUpdateConcurrencyException)
                {
                    _logger.LogWarning("Asset {Id} was deleted or modified during processing. Reverting storage file.", job.AssetId);

                    if (!string.IsNullOrEmpty(savedPath))
                    {
                        try
                        {
                            // FIX: Ensure cleanup targets the correct provider
                            var provider = _storageResolver.GetProvider(asset.ProviderName);
                            await provider.DeleteFileAsync(savedPath);
                        }
                        catch (Exception cleanupEx)
                        {
                            _logger.LogError(cleanupEx, "Failed to cleanup orphaned storage file {Path} for asset {Id}.", savedPath, job.AssetId);
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to process asset {Id}.", job.AssetId);

                    // Revert storage upload on unexpected processing error to prevent leaks
                    if (!string.IsNullOrEmpty(savedPath))
                    {
                        try
                        {
                            // FIX: Ensure cleanup targets the correct provider
                            var provider = _storageResolver.GetProvider(asset.ProviderName);
                            await provider.DeleteFileAsync(savedPath);
                        }
                        catch { }
                    }

                    // Safely update failure status (guarded against concurrent deletion)
                    try
                    {
                        asset.Status = MediaProcessingStatus.Failed;
                        asset.ProcessingError = string.IsNullOrWhiteSpace(ex.Message)
                            ? "Processing failed."
                            : (ex.Message.Length > 500 ? ex.Message[..500] : ex.Message);
                        await _repository.SaveChangesAsync(ct);
                    }
                    catch (DbUpdateConcurrencyException)
                    {
                        _logger.LogWarning("Could not set failure status for asset {Id} because the entity was deleted.", job.AssetId);
                    }
                    catch (Exception dbEx)
                    {
                        _logger.LogError(dbEx, "Failed to persist failure status for asset {Id}.", job.AssetId);
                    }
                }
            }
            finally
            {
                if (File.Exists(job.TemporaryFilePath))
                {
                    try { File.Delete(job.TemporaryFilePath); } catch { }
                }
            }
        }
    }

    // ==========================================
    // 2. SLIM BACKGROUND WORKER (Just listens)
    // ==========================================
    public class MediaBackgroundWorker : BackgroundService
    {
        private readonly IMediaQueue _queue;
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<MediaBackgroundWorker> _logger;

        public MediaBackgroundWorker(IMediaQueue queue, IServiceProvider serviceProvider, ILogger<MediaBackgroundWorker> logger)
        {
            _queue = queue;
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Media Queue Listener started.");
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var job = await _queue.DequeueAsync(stoppingToken);
                    using var scope = _serviceProvider.CreateScope();
                    var processor = scope.ServiceProvider.GetRequiredService<IMediaProcessor>();

                    try
                    {
                        await processor.ProcessMediaJobAsync(job, stoppingToken);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to process media job {AssetId}.", job.AssetId);

                        // Fallback: If ProcessMediaJobAsync threw uncaught, mark asset as Failed in a clean scope
                        try
                        {
                            using var fallbackScope = _serviceProvider.CreateScope();
                            var fallbackRepo = fallbackScope.ServiceProvider.GetRequiredService<IRepository<MediaAsset>>();
                            var stranded = await fallbackRepo.GetByIdAsync(job.AssetId, stoppingToken);
                            if (stranded != null && stranded.Status == MediaProcessingStatus.Processing)
                            {
                                stranded.Status = MediaProcessingStatus.Failed;
                                stranded.ProcessingError = string.IsNullOrWhiteSpace(ex.Message)
                                    ? "Processing failed."
                                    : (ex.Message.Length > 500 ? ex.Message[..500] : ex.Message);
                                await fallbackRepo.SaveChangesAsync(stoppingToken);
                            }
                        }
                        catch (Exception fallbackEx)
                        {
                            _logger.LogError(fallbackEx, "Fallback failed to set failure status for asset {AssetId}.", job.AssetId);
                        }
                    }
                }
                catch (OperationCanceledException) { break; }
                catch (Exception ex) { _logger.LogError(ex, "Queue error."); }
            }
        }
    }

    // ==========================================
    // 3. RECONCILER & WATCHDOG (Startup & Periodic)
    // ==========================================
    public class MediaJobReconciler : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly IConfiguration _config;
        private readonly ILogger<MediaJobReconciler> _logger;
        private static readonly TimeSpan SweepInterval = TimeSpan.FromMinutes(2);

        public MediaJobReconciler(
            IServiceProvider serviceProvider,
            IConfiguration config,
            ILogger<MediaJobReconciler> logger)
        {
            _serviceProvider = serviceProvider;
            _config = config;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Reconciling orphaned media jobs on startup...");
            await ReconcileOrphanedJobsAsync(stoppingToken, isStartup: true);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await Task.Delay(SweepInterval, stoppingToken);
                    await ReconcileOrphanedJobsAsync(stoppingToken, isStartup: false);
                }
                catch (OperationCanceledException) { break; }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Periodic media reconciliation error.");
                }
            }
        }

        private async Task ReconcileOrphanedJobsAsync(CancellationToken ct, bool isStartup)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var repo = scope.ServiceProvider.GetRequiredService<IRepository<MediaAsset>>();
                var queue = scope.ServiceProvider.GetRequiredService<IMediaQueue>();

                var configuredPath = _config.GetValue<string>("MediaSettings:TempPath");
                string stagingDir;
                if (!string.IsNullOrWhiteSpace(configuredPath))
                {
                    stagingDir = Path.IsPathRooted(configuredPath)
                        ? configuredPath
                        : Path.Combine(AppDomain.CurrentDomain.BaseDirectory, configuredPath);
                }
                else
                {
                    stagingDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "App_Data", "temp");
                }

                if (!Directory.Exists(stagingDir))
                {
                    try { Directory.CreateDirectory(stagingDir); } catch { }
                }

                // Cleanup stale .tmp files older than 24h
                if (Directory.Exists(stagingDir))
                {
                    foreach (var file in Directory.GetFiles(stagingDir, "*.tmp")
                        .Select(f => new FileInfo(f))
                        .Where(f => f.LastWriteTimeUtc < DateTime.UtcNow.AddDays(-1)))
                    {
                        try { file.Delete(); } catch { }
                    }
                }

                // In startup mode, check all processing assets.
                // In periodic watchdog mode, only check assets that have been processing for > 5 minutes.
                var strandedQuery = repo.AsQueryable()
                    .Where(a => a.Status == MediaProcessingStatus.Processing);

                if (!isStartup)
                {
                    var timeoutThreshold = DateTime.UtcNow.AddMinutes(-5);
                    strandedQuery = strandedQuery.Where(a => a.CreatedAt < timeoutThreshold);
                }

                // Materialize the list completely into memory to prevent PostgreSQL data reader concurrency conflict
                var strandedAssets = await strandedQuery.ToListAsync(ct);

                if (strandedAssets.Count == 0) return;

                _logger.LogInformation("Found {Count} stranded processing media asset(s). Reconciling...", strandedAssets.Count);

                bool hasFailures = false;
                foreach (var asset in strandedAssets)
                {
                    var tempPath = Path.Combine(stagingDir, $"{asset.Id}.tmp");

                    if (File.Exists(tempPath))
                    {
                        try
                        {
                            await queue.EnqueueAsync(
                                new MediaProcessingJob(asset.Id, tempPath, asset.OriginalFileName, asset.ContentType, asset.ModuleContext),
                                ct);
                            _logger.LogInformation("Re-enqueued stranded asset {Id} for processing.", asset.Id);
                        }
                        catch (MediaQueueFullException)
                        {
                            _logger.LogWarning("Reconciliation halted: media queue is at capacity.");
                            break;
                        }
                    }
                    else
                    {
                        asset.Status = MediaProcessingStatus.Failed;
                        asset.ProcessingError = isStartup
                            ? "Interrupted by server restart; temp file lost."
                            : "Processing timed out; temporary file missing.";
                        hasFailures = true;
                    }
                }

                if (hasFailures)
                {
                    try
                    {
                        await repo.SaveChangesAsync(ct);
                        _logger.LogInformation("Successfully updated status for stranded failed assets.");
                    }
                    catch (Exception saveEx)
                    {
                        _logger.LogError(saveEx, "Failed to persist failure status for stranded assets.");
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Reconciliation failed.");
            }
        }
    }
}
