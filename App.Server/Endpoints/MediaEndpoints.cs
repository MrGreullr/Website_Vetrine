using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Settings;
using App.Application.Security;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using App.Infrastructure.Services.Media;

namespace App.Server.Endpoints;

public static class MediaEndpoints
{
    public static void MapMediaEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/media")
                       .WithTags("Media Management");

        // 1. Upload Local File
        group.MapPost("/upload", async (
            [FromForm] IFormFile file,
            [FromServices] IMediaCommandService commandService,
            [FromServices] ILoggerFactory loggerFactory,
            [FromServices] IConfiguration config,
            [FromServices] ISystemSettingsService? settingsService = null,
            [FromQuery] string moduleContext = "General",
            CancellationToken cancellationToken = default) =>
        {
            var logger = loggerFactory.CreateLogger("MediaEndpoints");

            if (file == null || file.Length == 0) return Results.BadRequest(new { message = "No file uploaded." });

            long maxFileSize = config.GetValue<long>("MediaSettings:MaxUploadSizeBytes", 50 * 1024 * 1024);
            if (settingsService != null)
            {
                var customMaxStr = await settingsService.GetValueAsync("MediaSettings:MaxUploadSizeBytes");
                if (!string.IsNullOrWhiteSpace(customMaxStr) && long.TryParse(customMaxStr, out var customMax))
                {
                    maxFileSize = customMax;
                }
            }

            if (file.Length > maxFileSize)
                return Results.BadRequest(new { message = "File exceeds the maximum allowed size." });

            var safeFileName = Path.GetFileName(file.FileName);
            var ext = Path.GetExtension(safeFileName).ToLowerInvariant();

            var allowedSignatures = new Dictionary<string, List<byte[]>>
            {
                { ".jpg", new() { new byte[] { 0xFF, 0xD8, 0xFF } } },
                { ".jpeg", new() { new byte[] { 0xFF, 0xD8, 0xFF } } },
                { ".jfif", new() { new byte[] { 0xFF, 0xD8, 0xFF } } },
                { ".png", new() { new byte[] { 0x89, 0x50, 0x4E, 0x47 } } },
                { ".bmp", new() { new byte[] { 0x42, 0x4D } } },
                { ".gif", new() { new byte[] { 0x47, 0x49, 0x46, 0x38 } } },
                { ".pdf", new() { new byte[] { 0x25, 0x50, 0x44, 0x46 } } }
            };

            if (ext != ".webp" && !allowedSignatures.ContainsKey(ext)) return Results.BadRequest(new { message = "File type not allowed." });

            using var stream = file.OpenReadStream();
            var header = new byte[12];
            var bytesRead = await stream.ReadAsync(header.AsMemory(0, header.Length), cancellationToken);

            // POINT 3 FIX: Safe position reset for non-seekable streams
            if (stream.CanSeek)
            {
                stream.Position = 0;
            }

            bool isValidSignature = false;
            if (ext == ".webp" && bytesRead >= 12)
            {
                isValidSignature = header.Take(4).SequenceEqual(new byte[] { 0x52, 0x49, 0x46, 0x46 }) &&
                                   header.Skip(8).Take(4).SequenceEqual(new byte[] { 0x57, 0x45, 0x42, 0x50 });
            }
            else if (bytesRead > 0 && allowedSignatures.TryGetValue(ext, out var signatures))
            {
                isValidSignature = signatures.Any(sig => header.Take(sig.Length).SequenceEqual(sig));
            }

            if (!isValidSignature) return Results.BadRequest(new { message = "File content does not match the file extension." });

            // Wrap the stream to enforce the quota dynamically during copy/processing
            using var quotaStream = new QuotaEnforcingStream(stream, maxFileSize);

            try
            {
                var asset = await commandService.UploadFileAsync(quotaStream, safeFileName, file.ContentType, moduleContext, cancellationToken);
                return Results.Ok(asset);
            }
            catch (MediaQueueFullException ex)
            {
                return Results.Problem(
                    detail: ex.Message,
                    statusCode: StatusCodes.Status503ServiceUnavailable,
                    title: "Service Unavailable");
            }
            catch (InvalidOperationException ex)
            {
                return Results.BadRequest(new { message = ex.Message });
            }
        })
        .WithName("UploadMedia")
        .DisableAntiforgery()
        .AllowAnonymous()
        .RequireRateLimiting("writeOnly");

        // 2. Add External Link
        group.MapPost("/external", async (
            [FromBody] ExternalLinkRequest request,
            [FromServices] IMediaCommandService commandService,
            CancellationToken cancellationToken = default) =>
        {
            if (string.IsNullOrWhiteSpace(request.Url)) return Results.BadRequest(new { message = "URL is required." });
            var asset = await commandService.AddExternalLinkAsync(request.Url, request.ModuleContext, cancellationToken);
            return Results.Ok(asset);
        })
        .WithName("AddExternalMedia")
        .RequireAuthorization(Permissions.Media.Upload)
        .RequireRateLimiting("writeOnly");

        // 3. Stream Media (supports optional ?w= width resizing & WebP caching)
        app.MapMethods("/api/media/{id:guid}/stream", new[] { "GET", "HEAD" }, async (
            Guid id,
            HttpContext httpContext,
            [FromServices] IMediaStreamService streamService,
            [FromServices] IWebHostEnvironment env,
            [FromQuery] int? w = null,
            CancellationToken cancellationToken = default) =>
        {
            int? targetWidth = w.HasValue ? Math.Clamp(w.Value, 160, 1920) : null;
            var etag = targetWidth.HasValue ? $"\"{id:N}-w{targetWidth.Value}\"" : $"\"{id:N}\"";
            if (httpContext.Request.Headers.IfNoneMatch == etag)
            {
                httpContext.Response.Headers.ETag = etag;
                httpContext.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                return Results.StatusCode(StatusCodes.Status304NotModified);
            }

            try
            {
                httpContext.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                httpContext.Response.Headers.ETag = etag;

                if (targetWidth.HasValue && httpContext.Request.Method != "HEAD")
                if (targetWidth.HasValue && targetWidth.Value > 0)
                {
                    var cacheDir = Path.Combine(env.WebRootPath ?? "wwwroot", ".cache", "media");
                    var cacheFile = Path.Combine(cacheDir, $"{id:N}_{targetWidth.Value}.webp");
                    if (File.Exists(cacheFile))
                    {
                        httpContext.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                        httpContext.Response.Headers.Vary = "Accept";
                        var cachedStream = new FileStream(cacheFile, FileMode.Open, FileAccess.Read, FileShare.Read, 4096, useAsync: true);
                        return Results.Stream(cachedStream, "image/webp", enableRangeProcessing: true);
                    }
                }

                var (stream, contentType, fileName, isExternal) = await streamService.GetMediaStreamAsync(id, cancellationToken);

                // Sanitize quotes & wrap filename using RFC 6266 compliance
                var sanitizedFileName = string.IsNullOrWhiteSpace(fileName)
                    ? "download"
                    : fileName.Replace("\"", "_");

                var contentDisposition = new ContentDispositionHeaderValue("inline")
                {
                    FileName = sanitizedFileName
                };

                httpContext.Response.Headers.Append("Content-Disposition", contentDisposition.ToString());

                if (httpContext.Request.Method == "HEAD")
                {
                    httpContext.Response.ContentType = contentType;
                    if (stream.CanSeek)
                    {
                        httpContext.Response.ContentLength = stream.Length;
                    }
                    stream.Dispose();
                    return Results.Ok();
                }

                if (targetWidth.HasValue &&
                    contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) &&
                    !contentType.Contains("svg", StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        using var image = await SixLabors.ImageSharp.Image.LoadAsync(stream, cancellationToken);
                        await stream.DisposeAsync();

                        if (image.Width > targetWidth.Value)
                        {
                            SixLabors.ImageSharp.Processing.ProcessingExtensions.Mutate(
                                image,
                                ctx => SixLabors.ImageSharp.Processing.ResizeExtensions.Resize(ctx, targetWidth.Value, 0));
                        }

                        var ms = new MemoryStream();
                        await SixLabors.ImageSharp.ImageExtensions.SaveAsWebpAsync(
                            image,
                            ms,
                            new SixLabors.ImageSharp.Formats.Webp.WebpEncoder
                            {
                                Quality = ImageCompressionHelper.DefaultQuality,
                                FileFormat = SixLabors.ImageSharp.Formats.Webp.WebpFileFormatType.Lossy,
                                Method = SixLabors.ImageSharp.Formats.Webp.WebpEncodingMethod.BestQuality
                            },
                            cancellationToken);
                        ms.Position = 0;

                        try
                        {
                            var cacheDir = Path.Combine(env.WebRootPath ?? "wwwroot", ".cache", "media");
                            Directory.CreateDirectory(cacheDir);
                            var cacheFile = Path.Combine(cacheDir, $"{id:N}_{targetWidth.Value}.webp");
                            await File.WriteAllBytesAsync(cacheFile, ms.ToArray(), cancellationToken);
                            ms.Position = 0;
                        }
                        catch { /* Ignore disk cache write errors */ }

                        httpContext.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                        httpContext.Response.Headers.Vary = "Accept";
                        return Results.Stream(ms, "image/webp", enableRangeProcessing: true);
                    }
                    catch
                    {
                        if (!stream.CanSeek) throw;
                        stream.Position = 0;
                    }
                }

                httpContext.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                httpContext.Response.Headers.Vary = "Accept";
                return Results.Stream(stream, contentType, enableRangeProcessing: true);
            }
            catch (InvalidOperationException ex) { return Results.Conflict(new { message = ex.Message }); }
            catch (FileNotFoundException) { return Results.NotFound(new { message = "Media asset not found." }); }
        })
        .WithName("StreamMedia")
        .AllowAnonymous();

        // 4. Soft Delete Media (Move to Archive)
        group.MapDelete("/{id:guid}", async (
            Guid id,
            [FromServices] IMediaCommandService commandService,
            [FromQuery] bool? force = false,
            CancellationToken cancellationToken = default) =>
        {
            try
            {
                var success = await commandService.SoftDeleteFileAsync(id, force ?? false, cancellationToken);
                return success ? Results.NoContent() : Results.NotFound();
            }
            catch (InvalidOperationException ex)
            {
                return Results.BadRequest(new { message = ex.Message });
            }
        })
        .WithName("DeleteMedia")
        .RequireAuthorization(Permissions.Media.Delete)
        .RequireRateLimiting("writeOnly");

        // 5. Check Media Usage
        group.MapGet("/{id:guid}/usage", async (
            Guid id,
            [FromServices] IMediaQueryService queryService,
            CancellationToken cancellationToken = default) =>
        {
            var usage = await queryService.CheckMediaUsageAsync(id, cancellationToken);
            return Results.Ok(usage);
        })
        .WithName("CheckMediaUsage")
        .RequireAuthorization(Permissions.Media.View);

        // 6. Platform Owner Archive: Get Archived Paged Media
        group.MapGet("/archive", async (
            [FromServices] IMediaQueryService queryService,
            [AsParameters] GetMediaPagedRequest request,
            CancellationToken cancellationToken = default) =>
        {
            var result = await queryService.GetArchivedPagedAsync(request, cancellationToken);
            return Results.Ok(result);
        })
        .WithName("GetArchivedMedia")
        .RequireAuthorization(policy => policy.RequireRole("Admin"));

        // 7. Platform Owner Archive: Restore Media
        group.MapPost("/{id:guid}/restore", async (
            Guid id,
            [FromServices] IMediaCommandService commandService,
            CancellationToken cancellationToken = default) =>
        {
            var asset = await commandService.RestoreFileAsync(id, cancellationToken);
            return asset != null ? Results.Ok(asset) : Results.NotFound(new { message = "Media asset not found in archive." });
        })
        .WithName("RestoreMedia")
        .RequireAuthorization(policy => policy.RequireRole("Admin"))
        .RequireRateLimiting("writeOnly");

        // 8. Platform Owner Archive: Permanently Delete Media
        group.MapDelete("/{id:guid}/permanent", async (
            Guid id,
            [FromServices] IMediaCommandService commandService,
            [FromQuery] bool? autoDetach = true,
            CancellationToken cancellationToken = default) =>
        {
            try
            {
                var success = await commandService.PermanentDeleteFileAsync(id, autoDetach ?? true, cancellationToken);
                return success ? Results.NoContent() : Results.NotFound(new { message = "Media asset not found in archive." });
            }
            catch (InvalidOperationException ex)
            {
                return Results.BadRequest(new { message = ex.Message });
            }
        })
        .WithName("PermanentDeleteMedia")
        .RequireAuthorization(policy => policy.RequireRole("Admin"))
        .RequireRateLimiting("writeOnly");

        // 9. Get Paged Active Media
        group.MapGet("/", async (
            [FromServices] IMediaQueryService queryService,
            [AsParameters] GetMediaPagedRequest request,
            CancellationToken cancellationToken = default) =>
        {
            var result = await queryService.GetPagedAsync(request, cancellationToken);
            return Results.Ok(result);
        })
        .WithName("GetPagedMedia")
        .RequireAuthorization(Permissions.Media.View);

        // 10. Get By Id
        group.MapGet("/{id:guid}", async (
            Guid id,
            [FromServices] IMediaQueryService queryService,
            CancellationToken cancellationToken = default) =>
        {
            var asset = await queryService.GetByIdAsync(id, cancellationToken);
            if (asset == null) return Results.NotFound(new { message = "Media asset not found." });
            return Results.Ok(asset);
        })
        .WithName("GetMediaById")
        .RequireAuthorization(Permissions.Media.View);

        // 11. Storage Stats & VPS Telemetry
        group.MapGet("/storage-stats", async (
            [FromServices] ApplicationDbContext context,
            [FromServices] ISystemSettingsService settingsService,
            [FromServices] IConfiguration config,
            [FromServices] IWebHostEnvironment env,
            CancellationToken cancellationToken = default) =>
        {
            // 1. VPS Drive Telemetry (safe, no directory walks)
            long vpsTotal = 0;
            long vpsFree = 0;
            try
            {
                var rootPath = env.WebRootPath ?? env.ContentRootPath ?? AppContext.BaseDirectory;
                var drivePath = Path.GetPathRoot(rootPath) ?? "/";
                var drive = new DriveInfo(drivePath);
                if (drive.IsReady)
                {
                    vpsTotal = drive.TotalSize;
                    vpsFree = drive.AvailableFreeSpace;
                }
            }
            catch
            {
                vpsTotal = 0;
                vpsFree = 0;
            }
            long vpsUsed = vpsTotal > vpsFree ? vpsTotal - vpsFree : 0;

            // 2. Active Media DB Stats aggregated via SQL projection (PERF-01: push aggregation down to database)
            var activeQuery = context.MediaAssets
                .AsNoTracking()
                .Where(a => a.IsActive);

            long totalFiles = await activeQuery.LongCountAsync(cancellationToken);
            long totalSizeBytes = await activeQuery.SumAsync(a => (long?)a.SizeBytes, cancellationToken) ?? 0L;

            // 3. Dynamic Quota resolution (Database SystemSettings takes precedence over appsettings.json)
            var quotaSetting = await settingsService.GetValueAsync("MediaSettings:StorageQuotaBytes");
            long quotaBytes = !string.IsNullOrWhiteSpace(quotaSetting) && long.TryParse(quotaSetting, out var qVal)
                ? qVal
                : config.GetValue<long>("MediaSettings:StorageQuotaBytes", 10L * 1024 * 1024 * 1024);

            double quotaUsagePct = quotaBytes > 0 ? Math.Round((double)totalSizeBytes / quotaBytes * 100, 2) : 0;

            // 4. Active Provider
            var activeProvider = await settingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider)
                ?? config.GetValue<string>("MediaSettings:ActiveProvider")
                ?? StorageProviderNames.Local;

            // 5. Category Breakdown pushed down to SQL GroupBy projection
            var categoryStatsRaw = await activeQuery
                .GroupBy(a => string.IsNullOrEmpty(a.ModuleContext) ? "General" : a.ModuleContext)
                .Select(g => new
                {
                    Module = g.Key,
                    Count = g.LongCount(),
                    SizeBytes = g.Sum(x => (long?)x.SizeBytes) ?? 0L
                })
                .ToListAsync(cancellationToken);

            var categoryBreakdown = categoryStatsRaw.ToDictionary(
                x => x.Module,
                x => new CategoryStorageStat(x.Count, x.SizeBytes)
            );

            var result = new MediaStorageStatsDto(
                vpsTotal,
                vpsFree,
                vpsUsed,
                totalFiles,
                totalSizeBytes,
                quotaBytes,
                quotaUsagePct,
                activeProvider,
                categoryBreakdown
            );

            return Results.Ok(result);
        })
        .WithName("GetMediaStorageStats")
        .RequireAuthorization(Permissions.Media.View);
    }
}
