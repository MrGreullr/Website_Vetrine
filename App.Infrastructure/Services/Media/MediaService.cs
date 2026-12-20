using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using App.Application.Common.Models;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Repositories;
using App.Application.Security;
using App.Domain.Entities;
using App.Infrastructure.Persistence;

namespace App.Infrastructure.Services.Media;

// ==========================================
// 1. QUERY SERVICE (Reads)
// ==========================================
public class MediaQueryService : IMediaQueryService
{
    private readonly IRepository<MediaAsset> _repository;
    private readonly ApplicationDbContext? _context;

    public MediaQueryService(IRepository<MediaAsset> repository, ApplicationDbContext? context = null)
    {
        _repository = repository;
        _context = context;
    }

    public async Task<MediaAsset?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await _repository.GetByIdAsync(id, asNoTracking: true, ct);

    public async Task<MediaAsset?> GetByIdAsync(Guid id, bool ignoreQueryFilters, CancellationToken ct = default) =>
        await _repository.GetByIdAsync(id, asNoTracking: true, ignoreQueryFilters: ignoreQueryFilters, ct);

    public async Task<IReadOnlyList<MediaAsset>> GetAllAsync(string? moduleContext = null, CancellationToken ct = default)
    {
        var query = _repository.AsQueryable(asNoTracking: true).Where(a => a.IsActive);
        if (!string.IsNullOrWhiteSpace(moduleContext)) query = query.Where(a => a.ModuleContext == moduleContext);
        return await query.OrderByDescending(a => a.CreatedAt).ToListAsync(ct);
    }

    public async Task<PagedResult<MediaAsset>> GetPagedAsync(GetMediaPagedRequest request, CancellationToken ct = default)
    {
        var query = _repository.AsQueryable(asNoTracking: true).Where(a => a.IsActive);

        if (!string.IsNullOrWhiteSpace(request.ModuleContext))
        {
            query = query.Where(a => a.ModuleContext == request.ModuleContext);
        }

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            var term = request.SearchTerm.Trim();
            var safeTerm = EscapeLikePattern(term);
            query = query.Where(a =>
                EF.Functions.Like(a.OriginalFileName, $"%{safeTerm}%", @"\") ||
                EF.Functions.Like(a.Path, $"%{safeTerm}%", @"\"));
        }

        if (!string.IsNullOrWhiteSpace(request.FileType))
        {
            query = request.FileType.ToLower() switch
            {
                "image" => query.Where(a => a.ContentType.StartsWith("image/")),
                "video" => query.Where(a => a.ContentType.StartsWith("video/")),
                "pdf" => query.Where(a => a.ContentType == "application/pdf"),
                "url" => query.Where(a => a.IsExternal),
                _ => query
            };
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(a => a.CreatedAt)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(ct);

        var totalPages = request.PageSize > 0
            ? (int)Math.Ceiling((double)totalCount / request.PageSize)
            : 0;

        return new PagedResult<MediaAsset>
        {
            Items = items,
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize,
            TotalPages = totalPages
        };
    }

    public async Task<PagedResult<MediaAsset>> GetArchivedPagedAsync(GetMediaPagedRequest request, CancellationToken ct = default)
    {
        var query = _repository.AsQueryable(asNoTracking: true, ignoreQueryFilters: true)
            .Where(a => !a.IsActive);

        if (!string.IsNullOrWhiteSpace(request.ModuleContext))
        {
            query = query.Where(a => a.ModuleContext == request.ModuleContext);
        }

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            var term = request.SearchTerm.Trim();
            var safeTerm = EscapeLikePattern(term);
            query = query.Where(a =>
                EF.Functions.Like(a.OriginalFileName, $"%{safeTerm}%", @"\") ||
                EF.Functions.Like(a.Path, $"%{safeTerm}%", @"\"));
        }

        if (!string.IsNullOrWhiteSpace(request.FileType))
        {
            query = request.FileType.ToLower() switch
            {
                "image" => query.Where(a => a.ContentType.StartsWith("image/")),
                "video" => query.Where(a => a.ContentType.StartsWith("video/")),
                "pdf" => query.Where(a => a.ContentType == "application/pdf"),
                "url" => query.Where(a => a.IsExternal),
                _ => query
            };
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(a => a.LastModifiedAt ?? a.CreatedAt)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(ct);

        var totalPages = request.PageSize > 0
            ? (int)Math.Ceiling((double)totalCount / request.PageSize)
            : 0;

        return new PagedResult<MediaAsset>
        {
            Items = items,
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize,
            TotalPages = totalPages
        };
    }

    public async Task<MediaUsageResult> CheckMediaUsageAsync(Guid id, CancellationToken ct = default)
    {
        var usages = new List<string>();

        if (_context == null)
        {
            return new MediaUsageResult(false, usages);
        }

        // 1. Check Projects (Hero)
        var heroProjects = await _context.CatalogItems
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.HeroImageMediaAssetId == id)
            .Select(p => p.Name)
            .ToListAsync(ct);

        foreach (var name in heroProjects)
        {
            usages.Add($"Projet '{name}' (Image principale)");
        }

        // 2. Check Projects (Gallery)
        var allProjects = await _context.CatalogItems
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Select(p => new { p.Name, p.GalleryMediaAssetIds })
            .ToListAsync(ct);

        foreach (var proj in allProjects)
        {
            if (proj.GalleryMediaAssetIds != null && proj.GalleryMediaAssetIds.Contains(id))
            {
                usages.Add($"Projet '{proj.Name}' (Galerie d'images)");
            }
        }

        // 3. Check Units (Cover and Blueprint)
        var unitRefs = await _context.ItemVariants
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(u => u.Project)
            .Where(u => u.CoverImageMediaAssetId == id || u.BlueprintMediaAssetId == id)
            .Select(u => new
            {
                UnitTitle = u.Typology ?? u.Level ?? "Lot",
                ProjectName = u.Project != null ? u.Project.Name : "Projet",
                IsCover = u.CoverImageMediaAssetId == id,
                IsBlueprint = u.BlueprintMediaAssetId == id
            })
            .ToListAsync(ct);

        foreach (var u in unitRefs)
        {
            if (u.IsCover)
                usages.Add($"Lot '{u.UnitTitle}' dans '{u.ProjectName}' (Image de couverture)");
            if (u.IsBlueprint)
                usages.Add($"Lot '{u.UnitTitle}' dans '{u.ProjectName}' (Plan d'architecte)");
        }

        // 4. Check Visitor Submissions
        var hasSubmissions = await _context.VisitorSubmissionMediaAssets
            .IgnoreQueryFilters()
            .AsNoTracking()
            .AnyAsync(v => v.MediaAssetId == id, ct);

        if (hasSubmissions)
        {
            usages.Add("Formulaire / Pièce jointe de candidature visiteur");
        }

        // 5. Check SystemSettings
        var asset = await _repository.GetByIdAsync(id, asNoTracking: true, ignoreQueryFilters: true, ct);
        if (asset != null)
        {
            var idStr = id.ToString();
            var pathStr = asset.Path;

            var relevantSettings = await _context.SystemSettings
                .AsNoTracking()
                .Where(s => s.Key.StartsWith("Home.") || s.Key.StartsWith("Locations.") || s.Key.StartsWith("News."))
                .ToListAsync(ct);

            foreach (var setting in relevantSettings)
            {
                if (string.IsNullOrEmpty(setting.Value)) continue;

                bool matches = (!string.IsNullOrEmpty(idStr) && setting.Value.Contains(idStr, StringComparison.OrdinalIgnoreCase))
                    || (!string.IsNullOrEmpty(pathStr) && setting.Value.Contains(pathStr, StringComparison.OrdinalIgnoreCase));

                if (matches)
                {
                    string label = setting.Key switch
                    {
                        "Home.HeroImagesJson" => "Diaporama de la page d'accueil",
                        "Home.AboutImageUrl" => "Image de la section À Propos",
                        "Locations.ImageUrl" => "Image de la section Notre Présence",
                        "News.ArticlesJson" => "Articles et actualités du site",
                        _ => setting.Key
                    };
                    usages.Add($"Paramètres du site ({label})");
                }
            }
        }

        return new MediaUsageResult(usages.Count > 0, usages);
    }

    public static string EscapeLikePattern(string term)
    {
        if (string.IsNullOrEmpty(term)) return string.Empty;

        return term
            .Replace(@"\", @"\\")
            .Replace("%", @"\%")
            .Replace("_", @"\_");
    }
}

// ==========================================
// 2. COMMAND SERVICE (Writes)
// ==========================================
public class MediaCommandService : IMediaCommandService
{
    private readonly IRepository<MediaAsset> _repository;
    private readonly IStorageProviderResolver _storageResolver;
    private readonly IConfiguration _config;
    private readonly IMediaQueue _mediaQueue;
    private readonly IMediaQueryService? _queryService;
    private readonly ApplicationDbContext? _context;

    public MediaCommandService(
        IRepository<MediaAsset> repository,
        IStorageProviderResolver storageResolver,
        IConfiguration config,
        IMediaQueue mediaQueue,
        IMediaQueryService? queryService = null,
        ApplicationDbContext? context = null)
    {
        _repository = repository;
        _storageResolver = storageResolver;
        _config = config;
        _mediaQueue = mediaQueue;
        _queryService = queryService;
        _context = context;
    }

    public async Task<MediaAsset> UploadFileAsync(Stream fileStream, string fileName, string contentType, string moduleContext, CancellationToken ct = default)
    {
        var maxQuotaBytes = _config.GetValue<long>("MediaSettings:StorageQuotaBytes", 10 * 1024 * 1024 * 1024L);
        if (_context != null)
        {
            var quotaSetting = await _context.SystemSettings
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Key == "MediaSettings:StorageQuotaBytes", ct);
            if (quotaSetting != null && long.TryParse(quotaSetting.Value, out var dynamicQuota))
            {
                maxQuotaBytes = dynamicQuota;
            }
        }
        var currentUsage = await _repository.AsQueryable(asNoTracking: true).Where(a => !a.IsExternal).SumAsync(a => a.SizeBytes, ct);

        // 1. Fail immediately if total storage quota is already exhausted
        long remainingQuota = maxQuotaBytes - currentUsage;
        if (remainingQuota <= 0)
        {
            throw new InvalidOperationException("Storage quota exceeded.");
        }

        // 2. Fast-fail check for seekable streams
        long inputLength = fileStream.CanSeek ? fileStream.Length : 0;
        if (inputLength > 0 && inputLength > remainingQuota)
        {
            throw new InvalidOperationException("Storage quota exceeded.");
        }

        var asset = new MediaAsset
        {
            OriginalFileName = fileName,
            SystemFileName = "processing",
            Path = "processing",
            Extension = Path.GetExtension(fileName),
            ContentType = contentType,
            SizeBytes = inputLength,
            IsExternal = false,
            ModuleContext = moduleContext,
            IsActive = true,
            ProviderName = await _storageResolver.GetActiveProviderNameAsync(),
            Status = MediaProcessingStatus.Processing
        };

        await _repository.AddAsync(asset, ct);
        await _repository.SaveChangesAsync(ct);

        var configuredPath = _config.GetValue<string>("MediaSettings:TempPath");
        string tempDirectory;
        if (!string.IsNullOrWhiteSpace(configuredPath))
        {
            tempDirectory = Path.IsPathRooted(configuredPath)
                ? configuredPath
                : Path.Combine(AppDomain.CurrentDomain.BaseDirectory, configuredPath);
        }
        else
        {
            tempDirectory = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "App_Data", "temp");
        }

        string tempFilePath = string.Empty;
        try
        {
            try
            {
                Directory.CreateDirectory(tempDirectory);
            }
            catch (Exception)
            {
                tempDirectory = Path.Combine(Path.GetTempPath(), "app-staging");
                Directory.CreateDirectory(tempDirectory);
            }

            tempFilePath = Path.Combine(tempDirectory, $"{asset.Id}.tmp");

            // 3. DEFENSE-IN-DEPTH: Wrap stream with remaining quota dynamically
            using var quotaStream = new QuotaEnforcingStream(fileStream, remainingQuota);

            using (var tempFileStream = new FileStream(tempFilePath, FileMode.Create, FileAccess.Write, FileShare.None, 8192, useAsync: true))
            {
                if (quotaStream.CanSeek) quotaStream.Position = 0;
                await quotaStream.CopyToAsync(tempFileStream, ct);
            }

            // Update recorded size if stream length was unknown during initial entity creation
            if (asset.SizeBytes == 0 && File.Exists(tempFilePath))
            {
                asset.SizeBytes = new FileInfo(tempFilePath).Length;
                await _repository.SaveChangesAsync(ct);
            }

            await _mediaQueue.EnqueueAsync(new MediaProcessingJob(asset.Id, tempFilePath, fileName, contentType, moduleContext), ct);
        }
        catch (Exception ex)
        {
            // Cleanup staging temp file and mark failure status if queue or quota stream throws
            if (!string.IsNullOrEmpty(tempFilePath) && File.Exists(tempFilePath))
            {
                try { File.Delete(tempFilePath); } catch { }
            }

            try
            {
                asset.Status = MediaProcessingStatus.Failed;
                asset.ProcessingError = string.IsNullOrWhiteSpace(ex.Message)
                    ? "Upload failed or storage quota exceeded during transfer."
                    : (ex.Message.Length > 500 ? ex.Message[..500] : ex.Message);
                await _repository.SaveChangesAsync(ct);
            }
            catch { }

            throw;
        }

        return asset;
    }

    public async Task<MediaAsset> AddExternalLinkAsync(string externalUrl, string moduleContext, CancellationToken ct = default)
    {
        if (!Uri.TryCreate(externalUrl, UriKind.Absolute, out var uriResult))
            throw new ArgumentException("Invalid external URL format.");

        if (!await SafeUrlValidator.IsPublicUrlAsync(uriResult, ct))
            throw new ArgumentException("External URL points to an unresolvable or restricted network address.");

        var asset = new MediaAsset
        {
            OriginalFileName = "External Link",
            SystemFileName = "external",
            Path = externalUrl,
            Extension = "",
            ContentType = "url",
            SizeBytes = 0,
            IsExternal = true,
            ModuleContext = moduleContext,
            IsActive = true,
            Status = MediaProcessingStatus.Ready
        };

        await _repository.AddAsync(asset, ct);
        await _repository.SaveChangesAsync(ct);
        return asset;
    }

    public async Task<bool> SoftDeleteFileAsync(Guid id, bool force = false, CancellationToken ct = default)
    {
        var asset = await _repository.GetByIdAsync(id, asNoTracking: false, ignoreQueryFilters: false, ct);
        if (asset == null) return false;

        if (asset.Status == MediaProcessingStatus.Processing)
            throw new InvalidOperationException("Impossible de supprimer un média en cours de traitement.");

        if (!force && _queryService != null)
        {
            var usage = await _queryService.CheckMediaUsageAsync(id, ct);
            if (usage.IsInUse)
            {
                throw new InvalidOperationException(
                    $"Ce média est actuellement utilisé ({string.Join(", ", usage.Usages)}). Confirmez la suppression pour forcer le déplacement vers l'archive.");
            }
        }

        asset.IsActive = false;
        await _repository.UpdateAsync(asset, ct);
        await _repository.SaveChangesAsync(ct);

        return true;
    }

    public async Task<MediaAsset?> RestoreFileAsync(Guid id, CancellationToken ct = default)
    {
        var asset = await _repository.GetByIdAsync(id, asNoTracking: false, ignoreQueryFilters: true, ct);
        if (asset == null) return null;

        asset.IsActive = true;
        await _repository.UpdateAsync(asset, ct);
        await _repository.SaveChangesAsync(ct);

        return asset;
    }

    public async Task<bool> PermanentDeleteFileAsync(Guid id, bool autoDetach = false, CancellationToken ct = default)
    {
        var asset = await _repository.GetByIdAsync(id, asNoTracking: true, ignoreQueryFilters: true, ct);
        if (asset == null) return false;

        if (_queryService != null)
        {
            var usage = await _queryService.CheckMediaUsageAsync(id, ct);
            if (usage.IsInUse && !autoDetach)
            {
                throw new InvalidOperationException(
                    $"Impossible de supprimer définitivement : ce fichier est actuellement utilisé ({string.Join(", ", usage.Usages)}). Veuillez d'abord détacher le fichier de ces éléments.");
            }
        }

        // Auto-detach dependencies if requested
        if (autoDetach && _context != null)
        {
            var heroProjects = await _context.CatalogItems
                .IgnoreQueryFilters()
                .Where(p => p.HeroImageMediaAssetId == id)
                .ToListAsync(ct);

            foreach (var p in heroProjects) p.HeroImageMediaAssetId = null;

            var galleryProjects = await _context.CatalogItems
                .IgnoreQueryFilters()
                .ToListAsync(ct);

            foreach (var p in galleryProjects)
            {
                if (p.GalleryMediaAssetIds != null && p.GalleryMediaAssetIds.Remove(id))
                {
                    _context.Entry(p).Property(x => x.GalleryMediaAssetIds).IsModified = true;
                }
            }

            var units = await _context.ItemVariants
                .IgnoreQueryFilters()
                .Where(u => u.CoverImageMediaAssetId == id || u.BlueprintMediaAssetId == id)
                .ToListAsync(ct);

            foreach (var u in units)
            {
                if (u.CoverImageMediaAssetId == id) u.CoverImageMediaAssetId = null;
                if (u.BlueprintMediaAssetId == id) u.BlueprintMediaAssetId = null;
            }

            var vAssets = await _context.VisitorSubmissionMediaAssets
                .IgnoreQueryFilters()
                .Where(v => v.MediaAssetId == id)
                .ToListAsync(ct);

            if (vAssets.Count > 0)
            {
                _context.VisitorSubmissionMediaAssets.RemoveRange(vAssets);
            }

            await _context.SaveChangesAsync(ct);
        }

        // 1. Delete physical file (if not external)
        if (!asset.IsExternal && !string.IsNullOrWhiteSpace(asset.Path))
        {
            try
            {
                await _storageResolver.GetProvider(asset.ProviderName).DeleteFileAsync(asset.Path);
            }
            catch (Exception)
            {
                // Storage failure shouldn't abort DB cleanup
            }
        }

        // 2. Hard delete in repository
        var deleted = await _repository.HardDeleteAsync(id, ct);
        if (!deleted) return false;
        await _repository.SaveChangesAsync(ct);

        return true;
    }

    public Task<bool> DeleteFileAsync(Guid id, CancellationToken ct = default)
    {
        // By default, DeleteFileAsync acts as soft delete with force=true for backward compatibility
        return SoftDeleteFileAsync(id, force: true, ct);
    }
}

// ==========================================
// 3. STREAM SERVICE 
// ==========================================
public class MediaStreamService : IMediaStreamService
{
    private readonly IRepository<MediaAsset> _repository;
    private readonly IStorageProviderResolver _storageResolver;
    private readonly IHttpClientFactory _httpClientFactory;

    public MediaStreamService(IRepository<MediaAsset> repository, IStorageProviderResolver storageResolver, IHttpClientFactory httpClientFactory)
    {
        _repository = repository;
        _storageResolver = storageResolver;
        _httpClientFactory = httpClientFactory;
    }

    public async Task<(Stream Stream, string ContentType, string FileName, bool IsExternal)> GetMediaStreamAsync(Guid id, CancellationToken ct = default)
    {
        var asset = await _repository.GetByIdAsync(id, asNoTracking: true, ct);
        if (asset == null) throw new FileNotFoundException("Media asset not found.");
        if (asset.Status == MediaProcessingStatus.Processing)
            throw new InvalidOperationException("Media asset is currently processing.");

        if (asset.IsExternal)
        {
            try
            {
                var client = _httpClientFactory.CreateClient("MediaExternal");
                var response = await client.GetAsync(asset.Path, HttpCompletionOption.ResponseHeadersRead, ct);
                response.EnsureSuccessStatusCode();

                return (new HttpResponseProxyStream(await response.Content.ReadAsStreamAsync(ct), response),
                        response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream",
                        asset.OriginalFileName,
                        true);
            }
            catch (HttpRequestException ex)
            {
                throw new FileNotFoundException("External media unreachable or restricted.", ex);
            }
        }
        else
        {
            var stream = await _storageResolver.GetProvider(asset.ProviderName).GetFileStreamAsync(asset.Path);
            if (stream == null) throw new FileNotFoundException("Physical file is missing.");

            return (stream, asset.ContentType, asset.OriginalFileName, false);
        }
    }

    private sealed class HttpResponseProxyStream : Stream
    {
        private readonly Stream _inner;
        private readonly IDisposable _response;

        public HttpResponseProxyStream(Stream inner, IDisposable response)
        {
            _inner = inner;
            _response = response;
        }

        public override bool CanRead => _inner.CanRead;
        public override bool CanSeek => _inner.CanSeek;
        public override bool CanWrite => _inner.CanWrite;
        public override long Length => _inner.Length;
        public override long Position { get => _inner.Position; set => _inner.Position = value; }

        public override void Flush() => _inner.Flush();
        public override int Read(byte[] buffer, int offset, int count) => _inner.Read(buffer, offset, count);
        public override long Seek(long offset, SeekOrigin origin) => _inner.Seek(offset, origin);
        public override void SetLength(long value) => _inner.SetLength(value);
        public override void Write(byte[] buffer, int offset, int count) => _inner.Write(buffer, offset, count);

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                _inner.Dispose();
                _response.Dispose();
            }
            base.Dispose(disposing);
        }

        public override async ValueTask DisposeAsync()
        {
            await _inner.DisposeAsync();
            _response.Dispose();
            GC.SuppressFinalize(this);
            await base.DisposeAsync();
        }
    }
}
