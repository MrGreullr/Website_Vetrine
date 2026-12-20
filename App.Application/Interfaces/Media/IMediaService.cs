using App.Application.Common.Models;
using App.Application.DTOs.Media;
using App.Domain.Entities;

namespace App.Application.Interfaces.Media
{
    public record MediaUsageResult(bool IsInUse, IReadOnlyList<string> Usages);

    public interface IMediaQueryService
    {
        Task<MediaAsset?> GetByIdAsync(Guid id, CancellationToken ct = default);
        Task<MediaAsset?> GetByIdAsync(Guid id, bool ignoreQueryFilters, CancellationToken ct = default);
        Task<IReadOnlyList<MediaAsset>> GetAllAsync(string? moduleContext = null, CancellationToken ct = default);
        Task<PagedResult<MediaAsset>> GetPagedAsync(GetMediaPagedRequest request, CancellationToken ct = default);
        Task<PagedResult<MediaAsset>> GetArchivedPagedAsync(GetMediaPagedRequest request, CancellationToken ct = default);
        Task<MediaUsageResult> CheckMediaUsageAsync(Guid id, CancellationToken ct = default);
    }

    public interface IMediaCommandService
    {
        Task<MediaAsset> UploadFileAsync(Stream fileStream, string fileName, string contentType, string moduleContext, CancellationToken ct = default);
        Task<MediaAsset> AddExternalLinkAsync(string externalUrl, string moduleContext, CancellationToken ct = default);
        Task<bool> DeleteFileAsync(Guid id, CancellationToken ct = default);
        Task<bool> SoftDeleteFileAsync(Guid id, bool force = false, CancellationToken ct = default);
        Task<MediaAsset?> RestoreFileAsync(Guid id, CancellationToken ct = default);
        Task<bool> PermanentDeleteFileAsync(Guid id, bool autoDetach = false, CancellationToken ct = default);
    }

    public interface IMediaStreamService
    {
        Task<(Stream Stream, string ContentType, string FileName, bool IsExternal)> GetMediaStreamAsync(Guid id, CancellationToken ct = default);
    }

    public interface IMediaProcessor
    {
        Task ProcessMediaJobAsync(MediaProcessingJob job, CancellationToken ct = default);
    }
}
