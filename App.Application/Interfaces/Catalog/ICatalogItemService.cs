using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using App.Application.Common.Models;
using App.Application.DTOs.Catalog;

namespace App.Application.Interfaces.Catalog
{
    public interface ICatalogItemService
    {
        // Public Catalog Queries (lang resolves optional localized fields cleanly)
        Task<PagedResult<CatalogItemSummaryDto>> GetPublicCatalogAsync(int page, int pageSize, CatalogSearchFilter? filter, CancellationToken ct = default, string? lang = null);
        Task<CatalogFilterOptionsDto> GetCatalogFilterOptionsAsync(CancellationToken ct = default, string? lang = null);
        Task<IReadOnlyList<CatalogItemSummaryDto>> GetFeaturedProjectsAsync(int limit = 3, CancellationToken ct = default, string? lang = null);
        Task<IReadOnlyList<CatalogCardDto>> GetPublicPropertiesAsync(int limit = 4, CancellationToken ct = default, string? lang = null);
        Task<CatalogItemDisplayDto?> GetProjectDetailsAsync(Guid id, CancellationToken ct = default, string? lang = null);
        Task<CatalogItemDisplayDto?> GetProjectBySlugAsync(string slug, CancellationToken ct = default, string? lang = null);

        // Admin Project Management
        Task<PagedResult<CatalogItemSummaryDto>> GetProjectsPagedAsync(int page, int pageSize, string? searchTerm, CancellationToken ct = default);
        Task<CatalogItemDisplayDto> CreateProjectAsync(CreateCatalogItemDto request, CancellationToken ct = default);
        Task<CatalogItemDisplayDto?> UpdateProjectAsync(UpdateCatalogItemDto request, CancellationToken ct = default);
        Task<bool> DeleteProjectAsync(Guid id, CancellationToken ct = default);

        // Admin Variant Management
        Task<VariantDto> AddUnitAsync(CreateVariantDto request, CancellationToken ct = default);
        Task<VariantDto?> UpdateUnitAsync(UpdateVariantDto request, CancellationToken ct = default);
        Task<bool> DeleteUnitAsync(Guid unitId, CancellationToken ct = default);
    }
}
