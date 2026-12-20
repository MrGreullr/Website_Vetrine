using System;
using System.Threading;
using System.Threading.Tasks;
using App.Application.Common.Models;
using App.Application.DTOs.Archive;

namespace App.Application.Interfaces.Archive
{
    public interface IArchiveService
    {
        Task<PagedResult<ArchivedItemDto>> GetArchivedItemsAsync(GetArchivedItemsRequest request, CancellationToken ct = default);
        Task<ArchiveCountsDto> GetArchiveCountsAsync(CancellationToken ct = default);
        Task<ArchiveUsageDetailsDto> GetUsageDetailsAsync(string entityType, Guid id, CancellationToken ct = default);
        Task<bool> RestoreItemAsync(string entityType, Guid id, CancellationToken ct = default);
        Task<bool> PermanentlyDeleteItemAsync(string entityType, Guid id, bool autoDetach = true, CancellationToken ct = default);
    }
}
