using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using App.Infrastructure.Persistence;

namespace App.Infrastructure.Services.Catalog
{
    public sealed class CatalogDataNormalizationService
    {
        private readonly ApplicationDbContext _db;
        private readonly ILogger<CatalogDataNormalizationService> _logger;

        public CatalogDataNormalizationService(
            ApplicationDbContext db,
            ILogger<CatalogDataNormalizationService> logger)
        {
            _db = db;
            _logger = logger;
        }

        public async Task RunAsync(CancellationToken ct = default)
        {
            var items = await _db.CatalogItems
                .Where(i => string.IsNullOrEmpty(i.Slug))
                .ToListAsync(ct);

            if (items.Count == 0) return;

            var existingSlugs = await _db.CatalogItems
                .AsNoTracking()
                .Where(i => !string.IsNullOrEmpty(i.Slug))
                .Select(i => i.Slug)
                .ToListAsync(ct);

            var usedSlugs = existingSlugs.ToHashSet(StringComparer.OrdinalIgnoreCase);

            foreach (var item in items)
            {
                if (string.IsNullOrWhiteSpace(item.Name)) continue;

                var baseSlug = CatalogItemService.GenerateSlug(item.Name);
                var candidate = baseSlug;
                var suffix = 2;
                while (usedSlugs.Contains(candidate))
                {
                    candidate = $"{baseSlug}-{suffix++}";
                }

                item.Slug = candidate;
                usedSlugs.Add(candidate);
            }

            await _db.SaveChangesAsync(ct);
            _logger.LogInformation("CatalogDataNormalizationService populated missing slugs for {Count} catalog items.", items.Count);
        }
    }
}
