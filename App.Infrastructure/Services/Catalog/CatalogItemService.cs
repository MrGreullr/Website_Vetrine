using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using App.Application.Common.Models;
using App.Application.DTOs.Catalog;
using App.Application.DTOs.Settings;
using App.Application.Exceptions;
using App.Application.Interfaces.Catalog;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities;
using App.Domain.Entities.Catalog;
using App.Infrastructure.Persistence;

namespace App.Infrastructure.Services.Catalog
{
    public class CatalogItemService : ICatalogItemService
    {
        private const int MaxPageSize = 50;
        private readonly IRepository<CatalogItem> _itemRepo;
        private readonly IRepository<ItemVariant> _variantRepo;
        private readonly ApplicationDbContext _dbContext;

        public CatalogItemService(
            IRepository<CatalogItem> itemRepo,
            IRepository<ItemVariant> variantRepo,
            ApplicationDbContext dbContext)
        {
            _itemRepo = itemRepo;
            _variantRepo = variantRepo;
            _dbContext = dbContext;
        }

        // ==========================================
        // PUBLIC CATALOG QUERIES
        // ==========================================

        public async Task<PagedResult<CatalogItemSummaryDto>> GetPublicCatalogAsync(
            int page,
            int pageSize,
            CatalogSearchFilter? filter,
            CancellationToken ct = default,
            string? lang = null)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

            var query = _itemRepo.AsQueryable(asNoTracking: true)
                .Include(p => p.HeroImageMediaAsset)
                .Where(p => p.IsActive);

            if (filter is not null)
            {
                if (filter.IsFeatured.HasValue)
                    query = query.Where(p => p.IsFeatured == filter.IsFeatured.Value);

                var isPostgres = _dbContext.Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true;

                if (!string.IsNullOrWhiteSpace(filter.Location))
                {
                    var locTerm = $"%{filter.Location.Trim()}%";
                    query = isPostgres
                        ? query.Where(p => EF.Functions.ILike(p.Location, locTerm) || EF.Functions.ILike(p.TranslationsJson, locTerm))
                        : query.Where(p => EF.Functions.Like(p.Location, locTerm) || EF.Functions.Like(p.TranslationsJson, locTerm));
                }

                if (!string.IsNullOrWhiteSpace(filter.Status))
                {
                    var statusTerm = $"%{filter.Status.Trim()}%";
                    query = isPostgres
                        ? query.Where(p => EF.Functions.ILike(p.Status, statusTerm) || EF.Functions.ILike(p.TranslationsJson, statusTerm))
                        : query.Where(p => EF.Functions.Like(p.Status, statusTerm) || EF.Functions.Like(p.TranslationsJson, statusTerm));
                }

                if (!string.IsNullOrWhiteSpace(filter.Typology))
                {
                    var typoTerm = $"%{filter.Typology.Trim()}%";
                    query = isPostgres
                        ? query.Where(p => p.Units.Any(u => EF.Functions.ILike(u.Typology, typoTerm) || EF.Functions.ILike(u.TranslationsJson, typoTerm)))
                        : query.Where(p => p.Units.Any(u => EF.Functions.Like(u.Typology, typoTerm) || EF.Functions.Like(u.TranslationsJson, typoTerm)));
                }

                if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
                {
                    var term = $"%{filter.SearchTerm.Trim()}%";
                    query = isPostgres
                        ? query.Where(p => 
                            EF.Functions.ILike(p.Name, term) || 
                            EF.Functions.ILike(p.Location, term) || 
                            EF.Functions.ILike(p.Developer, term) ||
                            EF.Functions.ILike(p.ShortDescription, term) ||
                            EF.Functions.ILike(p.TranslationsJson, term) ||
                            p.Units.Any(u => !u.IsDeleted && (EF.Functions.ILike(u.Title, term) || EF.Functions.ILike(u.Typology, term))))
                        : query.Where(p => 
                            EF.Functions.Like(p.Name, term) || 
                            EF.Functions.Like(p.Location, term) || 
                            EF.Functions.Like(p.Developer, term) ||
                            EF.Functions.Like(p.ShortDescription, term) ||
                            EF.Functions.Like(p.TranslationsJson, term) ||
                            p.Units.Any(u => !u.IsDeleted && (EF.Functions.Like(u.Title, term) || EF.Functions.Like(u.Typology, term))));
                }
            }

            var totalCount = await query.CountAsync(ct);
            var items = await query
                .OrderByDescending(p => p.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(p => new
                {
                    Project = p,
                    TotalUnits = p.Units.Count(u => !u.IsDeleted && u.IsActive && u.Status != "Unavailable" && u.Status != "Sold" && u.Status != "Vendu"),
                    HasUnitDiscount = p.Units.Any(u => !u.IsDeleted && u.IsActive && u.HasDiscount),
                    FirstUnitDiscount = p.Units
                        .Where(u => !u.IsDeleted && u.IsActive && u.HasDiscount)
                        .Select(u => new { u.DiscountText, u.TranslationsJson })
                        .FirstOrDefault()
                })
                .ToListAsync(ct);

            return new PagedResult<CatalogItemSummaryDto>
            {
                Items = items.Select(x =>
                {
                    var unitDiscountText = ResolveUnitDiscountText(x.FirstUnitDiscount?.DiscountText, x.FirstUnitDiscount?.TranslationsJson, lang);
                    return MapSummary(x.Project, x.TotalUnits, x.HasUnitDiscount, unitDiscountText, lang, includeTranslations: false);
                }).ToList(),
                Page = page,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
            };
        }

        public async Task<CatalogFilterOptionsDto> GetCatalogFilterOptionsAsync(CancellationToken ct = default, string? lang = null)
        {
            var activeProjects = await _itemRepo.AsQueryable(asNoTracking: true)
                .Where(p => p.IsActive)
                .Select(p => new { p.Location, p.Status, p.TranslationsJson })
                .ToListAsync(ct);

            var activeVariants = await _variantRepo.AsQueryable(asNoTracking: true)
                .Where(u => u.IsActive && u.Project.IsActive)
                .Select(u => new { u.Typology, u.TranslationsJson })
                .ToListAsync(ct);

            var locations = activeProjects
                .Select(p => PickItemString(p.TranslationsJson, lang, t => t.Location, p.Location))
                .Where(l => !string.IsNullOrWhiteSpace(l))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(l => l)
                .ToList();

            var projectStatuses = activeProjects
                .Select(p => PickItemString(p.TranslationsJson, lang, t => t.Status, p.Status))
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(s => s)
                .ToList();

            var typologies = activeVariants
                .Select(u => PickVariantString(u.TranslationsJson, lang, t => t.Typology, u.Typology))
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(t => t)
                .ToList();

            return new CatalogFilterOptionsDto(locations, typologies, projectStatuses);
        }

        public async Task<IReadOnlyList<CatalogItemSummaryDto>> GetFeaturedProjectsAsync(int limit = 3, CancellationToken ct = default, string? lang = null)
        {
            limit = Math.Clamp(limit, 1, 3);

            var featuredQuery = _itemRepo.AsQueryable(asNoTracking: true)
                .Include(p => p.HeroImageMediaAsset)
                .Where(p => p.IsActive && p.IsFeatured)
                .OrderByDescending(p => p.CreatedAt);

            var featuredProjects = await featuredQuery
                .Take(limit)
                .Select(p => new
                {
                    Project = p,
                    TotalUnits = p.Units.Count(u => !u.IsDeleted && u.IsActive && u.Status != "Unavailable" && u.Status != "Sold" && u.Status != "Vendu"),
                    HasUnitDiscount = p.Units.Any(u => !u.IsDeleted && u.IsActive && u.HasDiscount),
                    FirstUnitDiscount = p.Units
                        .Where(u => !u.IsDeleted && u.IsActive && u.HasDiscount)
                        .Select(u => new { u.DiscountText, u.TranslationsJson })
                        .FirstOrDefault()
                })
                .ToListAsync(ct);

            return featuredProjects.Select(x =>
            {
                var unitDiscountText = ResolveUnitDiscountText(x.FirstUnitDiscount?.DiscountText, x.FirstUnitDiscount?.TranslationsJson, lang);
                return MapSummary(x.Project, x.TotalUnits, x.HasUnitDiscount, unitDiscountText, lang, includeTranslations: false);
            }).ToList();
        }

        public async Task<IReadOnlyList<CatalogCardDto>> GetPublicPropertiesAsync(int limit = 4, CancellationToken ct = default, string? lang = null)
        {
            limit = Math.Clamp(limit, 1, 4);

            var units = await _variantRepo.AsQueryable(asNoTracking: true)
                .Include(u => u.Project)
                .Include(u => u.CoverImageMediaAsset)
                .Where(u => u.IsActive && !u.IsDeleted && u.IsFeatured && u.Status != "Unavailable" && u.Status != "Sold" && u.Status != "Vendu" && u.Project != null && u.Project.IsActive && !u.Project.IsDeleted)
                .OrderByDescending(u => u.HasDiscount)
                .ThenByDescending(u => u.CreatedAt)
                .Take(limit)
                .ToListAsync(ct);

            return units.Select(u => new CatalogCardDto(
                u.Id,
                u.ProjectId,
                PickVariantString(u.TranslationsJson, lang, t => t.Title, u.Title),
                PickItemString(u.Project.TranslationsJson, lang, t => t.Name, u.Project.Name),
                PickItemString(u.Project.TranslationsJson, lang, t => t.Location, u.Project.Location),
                PickVariantString(u.TranslationsJson, lang, t => t.Typology, u.Typology),
                u.Status,
                u.Price,
                u.DimensionSpec,
                u.Bedrooms,
                u.Bathrooms,
                GetMediaUrl(u.CoverImageMediaAssetId, u.CoverImageMediaAsset?.Path, u.CoverImageMediaAsset?.IsExternal),
                $"/catalog/{(!string.IsNullOrWhiteSpace(u.Project.Slug) ? u.Project.Slug : u.ProjectId.ToString())}#variants-section",
                u.HasDiscount,
                PickVariantNullableString(u.TranslationsJson, lang, t => t.DiscountText, u.DiscountText),
                u.OriginalPrice,
                u.Project.Slug
            )).ToList();
        }

        public async Task<CatalogItemDisplayDto?> GetProjectDetailsAsync(Guid id, CancellationToken ct = default, string? lang = null)
        {
            var project = await _itemRepo.AsQueryable(asNoTracking: true)
                .Include(p => p.HeroImageMediaAsset)
                .Include(p => p.Units).ThenInclude(u => u.BlueprintMediaAsset)
                .Include(p => p.Units).ThenInclude(u => u.CoverImageMediaAsset)
                .FirstOrDefaultAsync(p => p.Id == id, ct);

            if (project is null) return null;

            var allMediaIds = (project.GalleryMediaAssetIds ?? new List<Guid>())
                .Concat(project.Vision?.Images?.Where(i => i.MediaAssetId.HasValue).Select(i => i.MediaAssetId!.Value) ?? Enumerable.Empty<Guid>())
                .Distinct()
                .ToList();

            if (project.HeroImageMediaAssetId.HasValue && project.HeroImageMediaAsset == null)
            {
                allMediaIds.Add(project.HeroImageMediaAssetId.Value);
            }

            Dictionary<Guid, MediaAsset> mediaDict = new();
            if (allMediaIds.Count > 0)
            {
                mediaDict = await _dbContext.MediaAssets.AsNoTracking()
                    .Where(m => allMediaIds.Contains(m.Id))
                    .ToDictionaryAsync(m => m.Id, ct);
            }

            return MapToDisplayDto(project, mediaDict, lang, includeTranslations: string.IsNullOrWhiteSpace(lang));
        }

        // ==========================================
        // ADMIN PROJECT MANAGEMENT
        // ==========================================

        public async Task<PagedResult<CatalogItemSummaryDto>> GetProjectsPagedAsync(int page, int pageSize, string? searchTerm, CancellationToken ct = default)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

            var query = _itemRepo.AsQueryable(asNoTracking: true)
                .Include(p => p.HeroImageMediaAsset)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                var term = searchTerm.Trim().ToLower();
                query = query.Where(p => p.Name.ToLower().Contains(term) || p.Location.ToLower().Contains(term) || p.Developer.ToLower().Contains(term));
            }

            var totalCount = await query.CountAsync(ct);
            var items = await query
                .OrderByDescending(p => p.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(p => new
                {
                    Project = p,
                    TotalUnits = p.Units.Count(u => !u.IsDeleted && u.IsActive && u.Status != "Unavailable" && u.Status != "Sold" && u.Status != "Vendu"),
                    HasUnitDiscount = p.Units.Any(u => !u.IsDeleted && u.IsActive && u.HasDiscount),
                    FirstUnitDiscountText = p.Units
                        .Where(u => !u.IsDeleted && u.IsActive && u.HasDiscount && !string.IsNullOrWhiteSpace(u.DiscountText))
                        .Select(u => u.DiscountText)
                        .FirstOrDefault()
                })
                .ToListAsync(ct);

            return new PagedResult<CatalogItemSummaryDto>
            {
                Items = items.Select(x => MapSummary(x.Project, x.TotalUnits, x.HasUnitDiscount, x.FirstUnitDiscountText, lang: null, includeTranslations: true)).ToList(),
                Page = page,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
            };
        }

        private static void ValidateProject(string name, string developer, string location, string deliveryDate, string status, string shortDescription)
        {
            var errors = new List<string>();
            if (string.IsNullOrWhiteSpace(name))
                errors.Add("Name is required.");
            else if (name.Length > 255)
                errors.Add("Name cannot exceed 255 characters.");

            if (!string.IsNullOrEmpty(developer) && developer.Length > 255)
                errors.Add("Organization cannot exceed 255 characters.");

            if (!string.IsNullOrEmpty(location) && location.Length > 500)
                errors.Add("Location cannot exceed 500 characters.");

            if (!string.IsNullOrEmpty(deliveryDate) && deliveryDate.Length > 100)
                errors.Add("Delivery date cannot exceed 100 characters.");

            if (!string.IsNullOrEmpty(status) && status.Length > 100)
                errors.Add("Status cannot exceed 100 characters.");

            if (!string.IsNullOrEmpty(shortDescription) && shortDescription.Length > 1000)
                errors.Add("Short description cannot exceed 1000 characters.");

            if (errors.Count > 0)
                throw new ValidationException(errors[0], errors);
        }

        private static void ValidateUnit(string level, string typology, string title, string surfaceHabitable, string? surfaceExt, decimal? price, int? bedrooms, int? bathrooms)
        {
            var errors = new List<string>();
            if (string.IsNullOrWhiteSpace(title))
                errors.Add("Variant title is required.");
            else if (title.Length > 255)
                errors.Add("Variant title cannot exceed 255 characters.");

            if (!string.IsNullOrEmpty(level) && level.Length > 50)
                errors.Add("Level cannot exceed 50 characters.");

            if (!string.IsNullOrEmpty(typology) && typology.Length > 100)
                errors.Add("Category cannot exceed 100 characters.");

            if (!string.IsNullOrEmpty(surfaceHabitable) && surfaceHabitable.Length > 50)
                errors.Add("Primary dimension cannot exceed 50 characters.");

            if (!string.IsNullOrEmpty(surfaceExt) && surfaceExt.Length > 50)
                errors.Add("Secondary dimension cannot exceed 50 characters.");

            if (price.HasValue && price.Value < 0)
                errors.Add("Price cannot be negative.");

            if (bedrooms.HasValue && bedrooms.Value < 0)
                errors.Add("Attribute 1 count cannot be negative.");

            if (bathrooms.HasValue && bathrooms.Value < 0)
                errors.Add("Attribute 2 count cannot be negative.");

            if (errors.Count > 0)
                throw new ValidationException(errors[0], errors);
        }

        public async Task<CatalogItemDisplayDto> CreateProjectAsync(CreateCatalogItemDto request, CancellationToken ct = default)
        {
            ValidateProject(request.Name, request.Developer, request.Location, request.DeliveryDate, request.Status, request.ShortDescription);

            var effectiveSlug = !string.IsNullOrWhiteSpace(request.Slug) ? GenerateSlug(request.Slug) : GenerateSlug(request.Name);
            var project = new CatalogItem
            {
                Name = request.Name,
                Slug = effectiveSlug,
                Developer = request.Developer,
                Location = request.Location,
                DeliveryDate = request.DeliveryDate,
                Status = request.Status,
                ShortDescription = request.ShortDescription,
                IsActive = request.IsActive,
                IsFeatured = request.IsFeatured,
                HasDiscount = request.HasDiscount,
                DiscountText = request.DiscountText,
                SeoDescription = string.IsNullOrWhiteSpace(request.SeoDescription) ? null : request.SeoDescription.Trim(),
                SeoKeywords = request.SeoKeywords?.Where(k => !string.IsNullOrWhiteSpace(k)).Select(k => k.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToList() ?? new(),
                TranslationsJson = SerializeTranslations(request.Translations),
                HeroImageMediaAssetId = request.HeroImageMediaAssetId,
                GalleryMediaAssetIds = request.GalleryMediaAssetIds ?? new(),
                Commitments = request.Commitments ?? new(),
                Vision = MapVision(request.Vision),
                Materials = MapMaterials(request.Materials)
            };

            if (request.Stats?.Count > 0)
            {
                project.Stats.AddRange(request.Stats.Select(s => new ItemStat { Label = s.Label, Value = s.Value }));
            }

            var strategy = _dbContext.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                await _itemRepo.AddAsync(project, ct);
                await _itemRepo.SaveChangesAsync(ct);
            });

            return await GetProjectDetailsAsync(project.Id, ct)
                   ?? throw new InvalidOperationException("Item creation completed but failed to reload.");
        }

        public async Task<CatalogItemDisplayDto?> UpdateProjectAsync(UpdateCatalogItemDto request, CancellationToken ct = default)
        {
            ValidateProject(request.Name, request.Developer, request.Location, request.DeliveryDate, request.Status, request.ShortDescription);

            var strategy = _dbContext.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                var project = await _itemRepo.AsQueryable()
                    .FirstOrDefaultAsync(p => p.Id == request.Id, ct);

                if (project is null)
                    throw new KeyNotFoundException($"Item with ID '{request.Id}' was not found.");

                project.Name = request.Name;
                if (!string.IsNullOrWhiteSpace(request.Slug))
                    project.Slug = GenerateSlug(request.Slug);
                else if (string.IsNullOrWhiteSpace(project.Slug))
                    project.Slug = GenerateSlug(request.Name);
                project.Developer = request.Developer;
                project.Location = request.Location;
                project.DeliveryDate = request.DeliveryDate;
                project.Status = request.Status;
                project.ShortDescription = request.ShortDescription;
                project.IsActive = request.IsActive;
                project.IsFeatured = request.IsFeatured;
                project.HasDiscount = request.HasDiscount;
                project.DiscountText = request.DiscountText;
                if (request.SeoDescription is not null)
                    project.SeoDescription = string.IsNullOrWhiteSpace(request.SeoDescription) ? null : request.SeoDescription.Trim();
                if (request.SeoKeywords is not null)
                    project.SeoKeywords = request.SeoKeywords.Where(k => !string.IsNullOrWhiteSpace(k)).Select(k => k.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                if (request.Translations is not null)
                    project.TranslationsJson = SerializeTranslations(request.Translations);
                project.HeroImageMediaAssetId = request.HeroImageMediaAssetId;
                project.GalleryMediaAssetIds = request.GalleryMediaAssetIds ?? new();
                project.Commitments = request.Commitments ?? new();
                project.LastModifiedAt = DateTime.UtcNow;

                // 1. Stats reconciliation in-place
                SynchronizeList(
                    project.Stats,
                    request.Stats,
                    (existing, incoming) =>
                    {
                        existing.Label = incoming.Label;
                        existing.Value = incoming.Value;
                    },
                    incoming => new ItemStat { Label = incoming.Label, Value = incoming.Value });

                // 2. Vision reconciliation in-place
                if (project.Vision == null)
                {
                    project.Vision = MapVision(request.Vision);
                }
                else
                {
                    project.Vision.Headline = request.Vision?.Headline ?? string.Empty;
                    project.Vision.QuoteText = request.Vision?.QuoteText ?? string.Empty;
                    project.Vision.QuoteAuthor = request.Vision?.QuoteAuthor ?? string.Empty;
                    project.Vision.Paragraphs = request.Vision?.Paragraphs ?? new();

                    SynchronizeList(
                        project.Vision.Images,
                        request.Vision?.Images,
                        (existing, incoming) =>
                        {
                            existing.MediaAssetId = incoming.MediaAssetId;
                            existing.Alt = incoming.Alt;
                            existing.Title = incoming.Title;
                            existing.Category = incoming.Category;
                            existing.HeightClass = incoming.HeightClass;
                        },
                        incoming => new OverviewImage
                        {
                            MediaAssetId = incoming.MediaAssetId,
                            Alt = incoming.Alt,
                            Title = incoming.Title,
                            Category = incoming.Category,
                            HeightClass = incoming.HeightClass
                        });
                }

                // 3. Materials reconciliation in-place
                if (project.Materials == null)
                {
                    project.Materials = MapMaterials(request.Materials);
                }
                else
                {
                    SynchronizeList(
                        project.Materials.MainSpecs,
                        request.Materials?.MainSpecs,
                        (existing, incoming) =>
                        {
                            existing.IconName = incoming.IconName;
                            existing.Title = incoming.Title;
                            existing.Description = incoming.Description;
                        },
                        incoming => new ItemSpecification
                        {
                            IconName = incoming.IconName,
                            Title = incoming.Title,
                            Description = incoming.Description
                        });

                    SynchronizeList(
                        project.Materials.TechHighlights,
                        request.Materials?.TechHighlights,
                        (existing, incoming) =>
                        {
                            existing.IconName = incoming.IconName;
                            existing.Title = incoming.Title;
                            existing.Description = incoming.Description;
                        },
                        incoming => new ItemSpecification
                        {
                            IconName = incoming.IconName,
                            Title = incoming.Title,
                            Description = incoming.Description
                        });
                }

                _dbContext.Entry(project).Property(p => p.GalleryMediaAssetIds).IsModified = true;
                _dbContext.Entry(project).Property(p => p.Commitments).IsModified = true;
                _dbContext.Entry(project).State = EntityState.Modified;

                await _itemRepo.UpdateAsync(project, ct);
                await _itemRepo.SaveChangesAsync(ct);
            });

            return await GetProjectDetailsAsync(request.Id, ct);
        }

        public async Task<bool> DeleteProjectAsync(Guid id, CancellationToken ct = default)
        {
            var strategy = _dbContext.Database.CreateExecutionStrategy();
            return await strategy.ExecuteAsync(async () =>
            {
                var project = await _dbContext.CatalogItems
                    .Include(p => p.Units)
                    .FirstOrDefaultAsync(p => p.Id == id, ct);

                if (project == null) return false;

                foreach (var unit in project.Units)
                {
                    unit.IsDeleted = true;
                    unit.DeletedAt = DateTime.UtcNow;
                }

                project.IsDeleted = true;
                project.DeletedAt = DateTime.UtcNow;

                await _dbContext.SaveChangesAsync(ct);
                return true;
            });
        }

        // ==========================================
        // ADMIN VARIANT MANAGEMENT
        // ==========================================

        public async Task<VariantDto> AddUnitAsync(CreateVariantDto request, CancellationToken ct = default)
        {
            ValidateUnit(request.Level, request.Typology, request.Title, request.DimensionSpec, request.SurfaceExt, request.Price, request.Bedrooms, request.Bathrooms);

            var projectExists = await _itemRepo.AsQueryable(asNoTracking: true).AnyAsync(p => p.Id == request.ProjectId, ct);
            if (!projectExists)
                throw new NotFoundException($"Item with ID '{request.ProjectId}' does not exist.");

            var unit = new ItemVariant
            {
                ProjectId = request.ProjectId,
                Level = request.Level ?? string.Empty,
                Typology = request.Typology ?? string.Empty,
                Title = request.Title ?? string.Empty,
                DimensionSpec = request.DimensionSpec ?? string.Empty,
                SurfaceExt = request.SurfaceExt ?? string.Empty,
                Price = request.Price,
                OriginalPrice = request.OriginalPrice,
                HasDiscount = request.HasDiscount,
                DiscountText = request.DiscountText,
                Bedrooms = Math.Max(0, request.Bedrooms ?? 0),
                Bathrooms = Math.Max(0, request.Bathrooms ?? 0),
                Status = string.IsNullOrWhiteSpace(request.Status) ? "Available" : request.Status,
                Rooms = request.Rooms?.Where(r => !string.IsNullOrWhiteSpace(r)).Select(r => r.Trim()).ToList() ?? new(),
                IsFeatured = request.IsFeatured,
                CoverImageMediaAssetId = request.CoverImageMediaAssetId,
                BlueprintMediaAssetId = request.BlueprintMediaAssetId,
                IsActive = true,
                TranslationsJson = SerializeTranslations(request.Translations)
            };

            await _variantRepo.AddAsync(unit, ct);
            await _variantRepo.SaveChangesAsync(ct);

            var reloaded = await _variantRepo.AsQueryable(asNoTracking: true)
                .Include(u => u.CoverImageMediaAsset)
                .Include(u => u.BlueprintMediaAsset)
                .FirstOrDefaultAsync(u => u.Id == unit.Id, ct);

            return MapToUnitDto(reloaded ?? unit, lang: null, includeTranslations: true);
        }

        public async Task<VariantDto?> UpdateUnitAsync(UpdateVariantDto request, CancellationToken ct = default)
        {
            ValidateUnit(request.Level, request.Typology, request.Title, request.DimensionSpec, request.SurfaceExt, request.Price, request.Bedrooms, request.Bathrooms);

            var unit = await _variantRepo.AsQueryable().FirstOrDefaultAsync(u => u.Id == request.Id && !u.IsDeleted, ct);
            if (unit is null) return null;

            unit.Level = request.Level ?? string.Empty;
            unit.Typology = request.Typology ?? string.Empty;
            unit.Title = request.Title ?? string.Empty;
            unit.DimensionSpec = request.DimensionSpec ?? string.Empty;
            unit.SurfaceExt = request.SurfaceExt ?? string.Empty;
            unit.Price = request.Price;
            unit.OriginalPrice = request.OriginalPrice;
            unit.HasDiscount = request.HasDiscount;
            unit.DiscountText = request.DiscountText;
            if (request.Bedrooms.HasValue) unit.Bedrooms = Math.Max(0, request.Bedrooms.Value);
            if (request.Bathrooms.HasValue) unit.Bathrooms = Math.Max(0, request.Bathrooms.Value);
            unit.Status = string.IsNullOrWhiteSpace(request.Status) ? unit.Status : request.Status;
            unit.Rooms = request.Rooms?.Where(r => !string.IsNullOrWhiteSpace(r)).Select(r => r.Trim()).ToList() ?? unit.Rooms;
            unit.IsFeatured = request.IsFeatured;
            unit.CoverImageMediaAssetId = request.CoverImageMediaAssetId;
            unit.BlueprintMediaAssetId = request.BlueprintMediaAssetId;
            if (request.Translations is not null)
                unit.TranslationsJson = SerializeTranslations(request.Translations);
            unit.LastModifiedAt = DateTime.UtcNow;

            await _variantRepo.UpdateAsync(unit, ct);
            await _variantRepo.SaveChangesAsync(ct);

            var reloaded = await _variantRepo.AsQueryable(asNoTracking: true)
                .Include(u => u.CoverImageMediaAsset)
                .Include(u => u.BlueprintMediaAsset)
                .FirstOrDefaultAsync(u => u.Id == unit.Id, ct);

            return MapToUnitDto(reloaded ?? unit, lang: null, includeTranslations: true);
        }

        public async Task<bool> DeleteUnitAsync(Guid unitId, CancellationToken ct = default)
        {
            var unit = await _variantRepo.AsQueryable().FirstOrDefaultAsync(u => u.Id == unitId, ct);
            if (unit == null) return false;

            unit.IsDeleted = true;
            unit.DeletedAt = DateTime.UtcNow;
            await _variantRepo.SaveChangesAsync(ct);
            return true;
        }

        // ==========================================
        // HELPERS & MAPPERS
        // ==========================================

        private static string? GetMediaUrl(Guid? mediaId, string? path = null, bool? isExternal = false)
        {
            if (!mediaId.HasValue) return null;
            return isExternal == true && !string.IsNullOrEmpty(path) ? path : $"/api/media/{mediaId.Value}/stream";
        }

        private static void SynchronizeList<TItem, TDto>(
            List<TItem> existingList,
            IList<TDto>? newItems,
            Action<TItem, TDto> updateAction,
            Func<TDto, TItem> createFunc)
        {
            var count = newItems?.Count ?? 0;
            var commonCount = Math.Min(existingList.Count, count);

            for (int i = 0; i < commonCount; i++)
            {
                updateAction(existingList[i], newItems![i]);
            }

            if (count > existingList.Count)
            {
                for (int i = existingList.Count; i < count; i++)
                {
                    existingList.Add(createFunc(newItems![i]));
                }
            }
            else if (existingList.Count > count)
            {
                for (int i = existingList.Count - 1; i >= count; i--)
                {
                    existingList.RemoveAt(i);
                }
            }
        }

        private static ItemOverview MapVision(CreateOverviewDto? dto)
        {
            if (dto == null) return new ItemOverview();
            return new ItemOverview
            {
                Headline = dto.Headline,
                Paragraphs = dto.Paragraphs ?? new(),
                QuoteText = dto.QuoteText,
                QuoteAuthor = dto.QuoteAuthor,
                Images = dto.Images?.Select(i => new OverviewImage
                {
                    MediaAssetId = i.MediaAssetId,
                    Alt = i.Alt,
                    Title = i.Title,
                    Category = i.Category,
                    HeightClass = i.HeightClass
                }).ToList() ?? new()
            };
        }

        private static ItemSpecifications MapMaterials(CreateSpecificationsDto? dto)
        {
            if (dto == null) return new ItemSpecifications();
            return new ItemSpecifications
            {
                MainSpecs = dto.MainSpecs?.Select(m => new ItemSpecification { IconName = m.IconName, Title = m.Title, Description = m.Description }).ToList() ?? new(),
                TechHighlights = dto.TechHighlights?.Select(m => new ItemSpecification { IconName = m.IconName, Title = m.Title, Description = m.Description }).ToList() ?? new()
            };
        }

        private static CatalogItemDisplayDto MapToDisplayDto(
            CatalogItem project,
            Dictionary<Guid, MediaAsset>? mediaDict = null,
            string? lang = null,
            bool includeTranslations = false)
        {
            var translations = ParseTranslations<CatalogItemTranslationDto>(project.TranslationsJson);
            var activeTr = ResolveTranslation(translations, lang);

            var resolvedUnits = project.Units
                .Where(u => !u.IsDeleted)
                .Select(u => MapToUnitDto(u, lang, includeTranslations))
                .ToList();

            var availableTypologies = resolvedUnits
                .Select(u => u.Typology)
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var galleryUrls = (project.GalleryMediaAssetIds ?? new List<Guid>())
                .Select(id =>
                {
                    if (mediaDict != null && mediaDict.TryGetValue(id, out var asset))
                    {
                        return GetMediaUrl(asset.Id, asset.Path, asset.IsExternal);
                    }
                    return GetMediaUrl(id);
                })
                .Where(url => url != null)
                .Select(url => url!)
                .ToList();

            string? heroImageUrl = null;
            if (project.HeroImageMediaAsset != null)
            {
                heroImageUrl = GetMediaUrl(project.HeroImageMediaAssetId, project.HeroImageMediaAsset.Path, project.HeroImageMediaAsset.IsExternal);
            }
            else if (project.HeroImageMediaAssetId.HasValue && mediaDict != null && mediaDict.TryGetValue(project.HeroImageMediaAssetId.Value, out var heroAsset))
            {
                heroImageUrl = GetMediaUrl(heroAsset.Id, heroAsset.Path, heroAsset.IsExternal);
            }
            else
            {
                heroImageUrl = GetMediaUrl(project.HeroImageMediaAssetId);
            }

            var resolvedStats = (activeTr?.Stats != null && activeTr.Stats.Count > 0)
                ? activeTr.Stats
                : project.Stats.Select(s => new StatDto(s.Label, s.Value)).ToList();

            var resolvedVisionHeadline = !string.IsNullOrWhiteSpace(activeTr?.VisionHeadline) ? activeTr.VisionHeadline : project.Vision.Headline;
            var resolvedVisionParagraphs = (activeTr?.VisionParagraphs != null && activeTr.VisionParagraphs.Count > 0) ? activeTr.VisionParagraphs : project.Vision.Paragraphs;
            var resolvedVisionQuoteText = !string.IsNullOrWhiteSpace(activeTr?.VisionQuoteText) ? activeTr.VisionQuoteText : project.Vision.QuoteText;
            var resolvedVisionQuoteAuthor = !string.IsNullOrWhiteSpace(activeTr?.VisionQuoteAuthor) ? activeTr.VisionQuoteAuthor : project.Vision.QuoteAuthor;

            var resolvedMainSpecs = (activeTr?.MainSpecs != null && activeTr.MainSpecs.Count > 0)
                ? activeTr.MainSpecs
                : project.Materials.MainSpecs.Select(m => new SpecificationDto(m.IconName, m.Title, m.Description)).ToList();
            var resolvedTechHighlights = (activeTr?.TechHighlights != null && activeTr.TechHighlights.Count > 0)
                ? activeTr.TechHighlights
                : project.Materials.TechHighlights.Select(m => new SpecificationDto(m.IconName, m.Title, m.Description)).ToList();

            var resolvedCommitments = (activeTr?.Commitments != null && activeTr.Commitments.Count > 0)
                ? activeTr.Commitments
                : (project.Commitments ?? new List<string>());

            var resolvedProjectDiscountText = !string.IsNullOrWhiteSpace(activeTr?.DiscountText)
                ? activeTr.DiscountText
                : project.DiscountText;

            var firstActiveUnitDiscount = resolvedUnits
                .FirstOrDefault(u => u.HasDiscount && !string.IsNullOrWhiteSpace(u.DiscountText))?.DiscountText;

            return new CatalogItemDisplayDto(
                project.Id,
                !string.IsNullOrWhiteSpace(activeTr?.Name) ? activeTr.Name : project.Name,
                !string.IsNullOrWhiteSpace(activeTr?.Developer) ? activeTr.Developer : project.Developer,
                !string.IsNullOrWhiteSpace(activeTr?.Location) ? activeTr.Location : project.Location,
                !string.IsNullOrWhiteSpace(activeTr?.DeliveryDate) ? activeTr.DeliveryDate : project.DeliveryDate,
                !string.IsNullOrWhiteSpace(activeTr?.Status) ? activeTr.Status : project.Status,
                !string.IsNullOrWhiteSpace(activeTr?.ShortDescription) ? activeTr.ShortDescription : project.ShortDescription,
                heroImageUrl,
                project.HeroImageMediaAssetId,
                galleryUrls,
                project.GalleryMediaAssetIds ?? new List<Guid>(), 
                availableTypologies,
                resolvedStats,
                new OverviewDto(
                    resolvedVisionHeadline,
                    resolvedVisionParagraphs,
                    resolvedVisionQuoteText,
                    resolvedVisionQuoteAuthor,
                    project.Vision.Images.Select(i =>
                    {
                        string? url = null;
                        if (i.MediaAssetId.HasValue && mediaDict != null && mediaDict.TryGetValue(i.MediaAssetId.Value, out var asset))
                        {
                            url = GetMediaUrl(asset.Id, asset.Path, asset.IsExternal);
                        }
                        else
                        {
                            url = GetMediaUrl(i.MediaAssetId);
                        }
                        return new OverviewImageDto(
                            i.MediaAssetId,
                            url,
                            i.Alt,
                            i.Title,
                            i.Category,
                            i.HeightClass);
                    }).ToList()
                ),
                new SpecificationsDto(resolvedMainSpecs, resolvedTechHighlights),
                resolvedUnits,
                project.IsFeatured,
                project.IsActive,
                resolvedCommitments,
                project.HasDiscount || resolvedUnits.Any(u => u.HasDiscount),
                !string.IsNullOrWhiteSpace(resolvedProjectDiscountText) ? resolvedProjectDiscountText : firstActiveUnitDiscount,
                project.Slug,
                (activeTr?.SeoKeywords != null && activeTr.SeoKeywords.Count > 0) ? activeTr.SeoKeywords : (project.SeoKeywords ?? new List<string>()),
                !string.IsNullOrWhiteSpace(activeTr?.SeoDescription) ? activeTr.SeoDescription : project.SeoDescription,
                includeTranslations ? translations : null
            );
        }

        public static string GenerateSlug(string input)
        {
            if (string.IsNullOrWhiteSpace(input)) return string.Empty;
            var normalized = input.Normalize(System.Text.NormalizationForm.FormD);
            var sb = new System.Text.StringBuilder();
            foreach (var c in normalized)
            {
                if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark)
                    sb.Append(c);
            }
            return System.Text.RegularExpressions.Regex.Replace(sb.ToString().ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
        }

        public async Task<CatalogItemDisplayDto?> GetProjectBySlugAsync(string slug, CancellationToken ct = default, string? lang = null)
        {
            if (string.IsNullOrWhiteSpace(slug)) return null;
            var normalized = GenerateSlug(slug);
            var candidates = await _itemRepo.AsQueryable(asNoTracking: true)
                .Where(p => p.IsActive && (p.Slug == normalized || p.Slug == slug))
                .Select(p => p.Id)
                .ToListAsync(ct);

            if (candidates.Count > 0)
                return await GetProjectDetailsAsync(candidates[0], ct, lang);

            var allItems = await _itemRepo.AsQueryable(asNoTracking: true)
                .Where(p => p.IsActive)
                .Select(p => new { p.Id, p.Name })
                .ToListAsync(ct);

            var match = allItems.FirstOrDefault(p => GenerateSlug(p.Name) == normalized);
            return match is not null ? await GetProjectDetailsAsync(match.Id, ct, lang) : null;
        }

        private static CatalogItemSummaryDto MapSummary(
            CatalogItem p,
            int totalUnits,
            bool hasUnitDiscount,
            string? firstUnitDiscountText,
            string? lang = null,
            bool includeTranslations = false)
        {
            var translations = ParseTranslations<CatalogItemTranslationDto>(p.TranslationsJson);
            var tr = ResolveTranslation(translations, lang);
            var discountText = !string.IsNullOrWhiteSpace(tr?.DiscountText) ? tr.DiscountText : p.DiscountText;

            return new(
                p.Id,
                !string.IsNullOrWhiteSpace(tr?.Name) ? tr.Name : p.Name,
                !string.IsNullOrWhiteSpace(tr?.Developer) ? tr.Developer : p.Developer,
                !string.IsNullOrWhiteSpace(tr?.Location) ? tr.Location : p.Location,
                !string.IsNullOrWhiteSpace(tr?.DeliveryDate) ? tr.DeliveryDate : p.DeliveryDate,
                !string.IsNullOrWhiteSpace(tr?.Status) ? tr.Status : p.Status,
                !string.IsNullOrWhiteSpace(tr?.ShortDescription) ? tr.ShortDescription : p.ShortDescription,
                GetMediaUrl(p.HeroImageMediaAssetId, p.HeroImageMediaAsset?.Path, p.HeroImageMediaAsset?.IsExternal),
                totalUnits,
                p.IsFeatured,
                p.IsActive,
                p.HasDiscount || hasUnitDiscount,
                !string.IsNullOrWhiteSpace(discountText) ? discountText : firstUnitDiscountText,
                p.Slug,
                (tr?.SeoKeywords != null && tr.SeoKeywords.Count > 0) ? tr.SeoKeywords : p.SeoKeywords,
                !string.IsNullOrWhiteSpace(tr?.SeoDescription) ? tr.SeoDescription : p.SeoDescription,
                includeTranslations ? translations : null);
        }

        private static VariantDto MapToUnitDto(ItemVariant u, string? lang = null, bool includeTranslations = false)
        {
            var translations = ParseTranslations<ItemVariantTranslationDto>(u.TranslationsJson);
            var tr = ResolveTranslation(translations, lang);

            return new VariantDto(
                u.Id,
                u.ProjectId,
                !string.IsNullOrWhiteSpace(tr?.Level) ? tr.Level : u.Level,
                !string.IsNullOrWhiteSpace(tr?.Typology) ? tr.Typology : u.Typology,
                !string.IsNullOrWhiteSpace(tr?.Title) ? tr.Title : u.Title,
                u.DimensionSpec,
                u.SurfaceExt,
                u.Price,
                u.Bedrooms,
                u.Bathrooms,
                u.Status,
                (tr?.Rooms != null && tr.Rooms.Count > 0) ? tr.Rooms : u.Rooms,
                u.IsFeatured,
                GetMediaUrl(u.CoverImageMediaAssetId, u.CoverImageMediaAsset?.Path, u.CoverImageMediaAsset?.IsExternal),
                GetMediaUrl(u.BlueprintMediaAssetId, u.BlueprintMediaAsset?.Path, u.BlueprintMediaAsset?.IsExternal),
                u.CoverImageMediaAssetId,
                u.BlueprintMediaAssetId,
                u.HasDiscount,
                !string.IsNullOrWhiteSpace(tr?.DiscountText) ? tr.DiscountText : u.DiscountText,
                u.OriginalPrice,
                includeTranslations ? translations : null
            );
        }

        private static Dictionary<string, T> ParseTranslations<T>(string? json)
        {
            if (string.IsNullOrWhiteSpace(json) || json.Trim() == "{}")
                return new Dictionary<string, T>(StringComparer.OrdinalIgnoreCase);

            try
            {
                var parsed = JsonSerializer.Deserialize<Dictionary<string, T>>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });
                return parsed != null
                    ? new Dictionary<string, T>(parsed, StringComparer.OrdinalIgnoreCase)
                    : new Dictionary<string, T>(StringComparer.OrdinalIgnoreCase);
            }
            catch
            {
                return new Dictionary<string, T>(StringComparer.OrdinalIgnoreCase);
            }
        }

        private static readonly JsonSerializerOptions _relaxedJsonOptions = new()
        {
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        };

        private static string SerializeTranslations<T>(Dictionary<string, T>? translations)
        {
            if (translations == null || translations.Count == 0)
                return "{}";

            var normalized = new Dictionary<string, T>(StringComparer.OrdinalIgnoreCase);
            foreach (var kvp in translations)
            {
                var code = SupportedLanguages.Normalize(kvp.Key, string.Empty);
                if (!string.IsNullOrEmpty(code) && kvp.Value != null)
                {
                    normalized[code] = kvp.Value;
                }
            }
            return normalized.Count == 0 ? "{}" : JsonSerializer.Serialize(normalized, _relaxedJsonOptions);
        }

        private static T? ResolveTranslation<T>(Dictionary<string, T> translations, string? lang) where T : class
        {
            if (string.IsNullOrWhiteSpace(lang) || translations.Count == 0) return null;
            var normalized = SupportedLanguages.Normalize(lang, string.Empty);
            if (string.IsNullOrEmpty(normalized)) return null;
            return translations.TryGetValue(normalized, out var value) ? value : null;
        }

        private static string PickItemString(string? json, string? lang, Func<CatalogItemTranslationDto, string?> selector, string fallback)
        {
            if (string.IsNullOrWhiteSpace(lang)) return fallback;
            var map = ParseTranslations<CatalogItemTranslationDto>(json);
            var tr = ResolveTranslation(map, lang);
            var val = tr != null ? selector(tr) : null;
            return !string.IsNullOrWhiteSpace(val) ? val : fallback;
        }

        private static string PickVariantString(string? json, string? lang, Func<ItemVariantTranslationDto, string?> selector, string fallback)
        {
            if (string.IsNullOrWhiteSpace(lang)) return fallback;
            var map = ParseTranslations<ItemVariantTranslationDto>(json);
            var tr = ResolveTranslation(map, lang);
            var val = tr != null ? selector(tr) : null;
            return !string.IsNullOrWhiteSpace(val) ? val : fallback;
        }

        private static string? PickVariantNullableString(string? json, string? lang, Func<ItemVariantTranslationDto, string?> selector, string? fallback)
        {
            if (string.IsNullOrWhiteSpace(lang)) return fallback;
            var map = ParseTranslations<ItemVariantTranslationDto>(json);
            var tr = ResolveTranslation(map, lang);
            var val = tr != null ? selector(tr) : null;
            return !string.IsNullOrWhiteSpace(val) ? val : fallback;
        }

        private static string? ResolveUnitDiscountText(string? baseDiscountText, string? translationsJson, string? lang)
        {
            return PickVariantNullableString(translationsJson, lang, t => t.DiscountText, baseDiscountText);
        }
    }
}
