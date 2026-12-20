using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using App.Application.Common.Models;
using App.Application.DTOs.Archive;
using App.Application.Interfaces.Archive;
using App.Application.Interfaces.Media;
using App.Domain.Entities;
using App.Domain.Entities.Catalog;
using App.Infrastructure.Persistence;

namespace App.Infrastructure.Services.Archive
{
    public class ArchiveService : IArchiveService
    {
        private readonly ApplicationDbContext _context;
        private readonly IStorageProviderResolver _storageResolver;
        private readonly ILogger<ArchiveService> _logger;

        public ArchiveService(
            ApplicationDbContext context,
            IStorageProviderResolver storageResolver,
            ILogger<ArchiveService> logger)
        {
            _context = context;
            _storageResolver = storageResolver;
            _logger = logger;
        }

        public async Task<ArchiveCountsDto> GetArchiveCountsAsync(CancellationToken ct = default)
        {
            var mediaCount = await _context.MediaAssets
                .IgnoreQueryFilters()
                .CountAsync(m => !m.IsActive, ct);

            var projectsCount = await _context.CatalogItems
                .IgnoreQueryFilters()
                .CountAsync(p => p.IsDeleted, ct);

            var unitsCount = await _context.ItemVariants
                .IgnoreQueryFilters()
                .CountAsync(u => u.IsDeleted, ct);

            var submissionsCount = await _context.VisitorSubmissions
                .IgnoreQueryFilters()
                .CountAsync(s => s.IsDeleted, ct);

            return new ArchiveCountsDto
            {
                Media = mediaCount,
                Projects = projectsCount,
                Units = unitsCount,
                Submissions = submissionsCount,
                Total = mediaCount + projectsCount + unitsCount + submissionsCount
            };
        }

        public async Task<PagedResult<ArchivedItemDto>> GetArchivedItemsAsync(GetArchivedItemsRequest request, CancellationToken ct = default)
        {
            var targetType = (request.EntityType ?? "all").Trim().ToLowerInvariant();
            var search = (request.SearchTerm ?? "").Trim().ToLowerInvariant();
            var allItems = new List<ArchivedItemDto>();

            // 1. Media Assets
            if (targetType == "all" || targetType == "media")
            {
                var query = _context.MediaAssets
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Where(m => !m.IsActive);

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(m =>
                        m.OriginalFileName.ToLower().Contains(search) ||
                        m.Path.ToLower().Contains(search) ||
                        m.ModuleContext.ToLower().Contains(search));
                }

                var mediaList = await query
                    .OrderByDescending(m => m.LastModifiedAt ?? m.CreatedAt)
                    .Take(200)
                    .Select(m => new ArchivedItemDto
                    {
                        Id = m.Id,
                        Title = m.OriginalFileName,
                        EntityType = "media",
                        EntityTypeDisplayName = "Médiathèque",
                        Subtitle = $"{m.ContentType} · {FormatBytes(m.SizeBytes)}" + (m.IsExternal ? " · Externe" : ""),
                        ThumbnailUrl = m.IsExternal ? m.Path : $"/api/media/{m.Id}/stream",
                        DeletedAt = m.LastModifiedAt ?? m.CreatedAt,
                        CreatedAt = m.CreatedAt,
                        DependenciesCount = 0
                    })
                    .ToListAsync(ct);

                allItems.AddRange(mediaList);
            }

            // 2. Real Estate Projects
            if (targetType == "all" || targetType == "project")
            {
                var query = _context.CatalogItems
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Include(p => p.Units)
                    .Where(p => p.IsDeleted);

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(p =>
                        p.Name.ToLower().Contains(search) ||
                        p.Location.ToLower().Contains(search) ||
                        p.Developer.ToLower().Contains(search));
                }

                var projectList = await query
                    .OrderByDescending(p => p.DeletedAt ?? p.LastModifiedAt ?? p.CreatedAt)
                    .Take(100)
                    .Select(p => new ArchivedItemDto
                    {
                        Id = p.Id,
                        Title = p.Name,
                        EntityType = "project",
                        EntityTypeDisplayName = "Élément Catalogue",
                        Subtitle = $"{p.Location} · {p.Units.Count} variantes associées",
                        ThumbnailUrl = p.HeroImageMediaAssetId.HasValue ? $"/api/media/{p.HeroImageMediaAssetId}/stream" : null,
                        DeletedAt = p.DeletedAt ?? p.LastModifiedAt,
                        CreatedAt = p.CreatedAt,
                        DependenciesCount = p.Units.Count
                    })
                    .ToListAsync(ct);

                allItems.AddRange(projectList);
            }

            // 3. Project Units
            if (targetType == "all" || targetType == "unit")
            {
                var query = _context.ItemVariants
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Include(u => u.Project)
                    .Where(u => u.IsDeleted);

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(u =>
                        u.Typology.ToLower().Contains(search) ||
                        u.Title.ToLower().Contains(search) ||
                        (u.Project != null && u.Project.Name.ToLower().Contains(search)));
                }

                var unitList = await query
                    .OrderByDescending(u => u.DeletedAt ?? u.LastModifiedAt ?? u.CreatedAt)
                    .Take(200)
                    .Select(u => new ArchivedItemDto
                    {
                        Id = u.Id,
                        Title = $"{u.Typology}{(string.IsNullOrWhiteSpace(u.Title) ? "" : " - " + u.Title)}",
                        EntityType = "unit",
                        EntityTypeDisplayName = "Variante / Module",
                        Subtitle = $"Offre: {(u.Project != null ? u.Project.Name : "Catalogue")} · Niveau: {u.Level}" +
                                   (u.Price.HasValue ? $" · {u.Price.Value:N0} DZD" : ""),
                        ThumbnailUrl = u.CoverImageMediaAssetId.HasValue ? $"/api/media/{u.CoverImageMediaAssetId}/stream" : null,
                        DeletedAt = u.DeletedAt ?? u.LastModifiedAt,
                        CreatedAt = u.CreatedAt,
                        DependenciesCount = u.Project != null ? 1 : 0
                    })
                    .ToListAsync(ct);

                allItems.AddRange(unitList);
            }

            // 4. Visitor Submissions
            if (targetType == "all" || targetType == "submission")
            {
                var query = _context.VisitorSubmissions
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Include(s => s.MediaAssets)
                    .Where(s => s.IsDeleted);

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(s =>
                        s.FullName.ToLower().Contains(search) ||
                        s.Phone.ToLower().Contains(search) ||
                        (s.BuildingName != null && s.BuildingName.ToLower().Contains(search)));
                }

                var submissionList = await query
                    .OrderByDescending(s => s.LastModifiedAt ?? s.CreatedAt)
                    .Take(100)
                    .Select(s => new ArchivedItemDto
                    {
                        Id = s.Id,
                        Title = $"{s.FullName} ({s.Type})",
                        EntityType = "submission",
                        EntityTypeDisplayName = "Candidature / Soumission",
                        Subtitle = $"{s.Phone} · {(string.IsNullOrWhiteSpace(s.BuildingName) ? "Général" : s.BuildingName)} · {s.MediaAssets.Count} pièce(s) jointe(s)",
                        ThumbnailUrl = null,
                        DeletedAt = s.LastModifiedAt ?? s.CreatedAt,
                        CreatedAt = s.CreatedAt,
                        DependenciesCount = s.MediaAssets.Count
                    })
                    .ToListAsync(ct);

                allItems.AddRange(submissionList);
            }

            // Order all results combined by deletion date descending
            var sortedList = allItems
                .OrderByDescending(x => x.DeletedAt ?? x.CreatedAt)
                .ToList();

            var totalCount = sortedList.Count;
            var page = Math.Max(1, request.Page);
            var pageSize = Math.Max(1, request.PageSize);
            var items = sortedList
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToList();

            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

            return new PagedResult<ArchivedItemDto>
            {
                Items = items,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        public async Task<ArchiveUsageDetailsDto> GetUsageDetailsAsync(string entityType, Guid id, CancellationToken ct = default)
        {
            var type = entityType.Trim().ToLowerInvariant();
            var result = new ArchiveUsageDetailsDto
            {
                Id = id,
                EntityType = type
            };

            switch (type)
            {
                case "media":
                    {
                        var media = await _context.MediaAssets
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .FirstOrDefaultAsync(m => m.Id == id, ct);

                        result.Title = media?.OriginalFileName ?? "Fichier média";

                        // Projects Hero
                        var heroProjects = await _context.CatalogItems
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .Where(p => p.HeroImageMediaAssetId == id)
                            .ToListAsync(ct);

                        foreach (var p in heroProjects)
                        {
                            result.Dependencies.Add(new ArchiveDependencyItemDto
                            {
                                TargetEntityType = "Élément Catalogue",
                                TargetName = p.Name,
                                FieldOrRelation = "Image principale (Hero)",
                                ActionDescription = "Sera détachée (le champ sera réinitialisé à vide)",
                                LocationClue = $"Gestion Catalogue > Offres > {p.Name}"
                            });
                        }

                        // Projects Gallery
                        var allProjects = await _context.CatalogItems
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .ToListAsync(ct);

                        foreach (var p in allProjects)
                        {
                            if (p.GalleryMediaAssetIds != null && p.GalleryMediaAssetIds.Contains(id))
                            {
                                result.Dependencies.Add(new ArchiveDependencyItemDto
                                {
                                    TargetEntityType = "Élément Catalogue",
                                    TargetName = p.Name,
                                    FieldOrRelation = "Galerie photo d'exposition",
                                    ActionDescription = "Sera retirée de la liste d'images de l'offre",
                                    LocationClue = $"Gestion Catalogue > Offres > {p.Name} > Galerie"
                                });
                            }
                        }

                        // Project Units
                        var units = await _context.ItemVariants
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .Include(u => u.Project)
                            .Where(u => u.CoverImageMediaAssetId == id || u.BlueprintMediaAssetId == id)
                            .ToListAsync(ct);

                        foreach (var u in units)
                        {
                            var projName = u.Project?.Name ?? "Projet";
                            if (u.CoverImageMediaAssetId == id)
                            {
                                result.Dependencies.Add(new ArchiveDependencyItemDto
                                {
                                    TargetEntityType = "Variante / Module",
                                    TargetName = $"{u.Typology} ({projName})",
                                    FieldOrRelation = "Image de couverture de la variante",
                                    ActionDescription = "Sera détachée de la variante",
                                    LocationClue = $"Gestion Catalogue > {projName} > Variantes"
                                });
                            }
                            if (u.BlueprintMediaAssetId == id)
                            {
                                result.Dependencies.Add(new ArchiveDependencyItemDto
                                {
                                    TargetEntityType = "Variante / Module",
                                    TargetName = $"{u.Typology} ({projName})",
                                    FieldOrRelation = "Document technique / Fiche",
                                    ActionDescription = "Sera détachée de la variante",
                                    LocationClue = $"Gestion Catalogue > {projName} > Variantes"
                                });
                            }
                        }

                        // System Settings
                        if (media != null)
                        {
                            var idStr = id.ToString();
                            var pathStr = media.Path;

                            var settings = await _context.SystemSettings
                                .AsNoTracking()
                                .Where(s => s.Key.StartsWith("Home.") || s.Key.StartsWith("Locations.") || s.Key.StartsWith("News."))
                                .ToListAsync(ct);

                            foreach (var s in settings)
                            {
                                if (string.IsNullOrEmpty(s.Value)) continue;
                                if ((!string.IsNullOrEmpty(idStr) && s.Value.Contains(idStr, StringComparison.OrdinalIgnoreCase)) ||
                                    (!string.IsNullOrEmpty(pathStr) && s.Value.Contains(pathStr, StringComparison.OrdinalIgnoreCase)))
                                {
                                    string label = s.Key switch
                                    {
                                        "Home.HeroImagesJson" => "Diaporama d'accueil (Hero)",
                                        "Home.AboutImageUrl" => "Image de la section À Propos",
                                        "Locations.ImageUrl" => "Image de la section Notre Présence",
                                        "News.ArticlesJson" => "Articles d'actualités",
                                        _ => s.Key
                                    };

                                    result.Dependencies.Add(new ArchiveDependencyItemDto
                                    {
                                        TargetEntityType = "Configuration de Vitrine",
                                        TargetName = label,
                                        FieldOrRelation = s.Key,
                                        ActionDescription = "Sera retirée de la liste d'images du site",
                                        LocationClue = "Paramètres Système > Site & Vitrine"
                                    });
                                }
                            }
                        }

                        // Visitor Submissions Attachments
                        var submissions = await _context.VisitorSubmissionMediaAssets
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .Include(v => v.VisitorSubmission)
                            .Where(v => v.MediaAssetId == id)
                            .ToListAsync(ct);

                        foreach (var sub in submissions)
                        {
                            result.Dependencies.Add(new ArchiveDependencyItemDto
                            {
                                TargetEntityType = "Candidature Visiteur",
                                TargetName = sub.VisitorSubmission?.FullName ?? "Visiteur",
                                FieldOrRelation = "Pièce jointe du formulaire",
                                ActionDescription = "Sera détachée de la candidature",
                                LocationClue = "Candidatures Visiteurs > Pièces jointes"
                            });
                        }

                        break;
                    }

                case "project":
                    {
                        var project = await _context.CatalogItems
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .Include(p => p.Units)
                            .FirstOrDefaultAsync(p => p.Id == id, ct);

                        result.Title = project?.Name ?? "Élément Catalogue";

                        if (project != null)
                        {
                            foreach (var u in project.Units)
                            {
                                result.Dependencies.Add(new ArchiveDependencyItemDto
                                {
                                    TargetEntityType = "Variante / Module",
                                    TargetName = $"{u.Typology}{(string.IsNullOrWhiteSpace(u.Title) ? "" : " (" + u.Title + ")")}",
                                    FieldOrRelation = "Variante dépendante de cette offre",
                                    ActionDescription = "Sera définitivement supprimée en cascade avec l'offre",
                                    LocationClue = $"Offre {project.Name} > Variantes"
                                });
                            }

                            // Submissions referencing this building
                            var matchingSubmissions = await _context.VisitorSubmissions
                                .IgnoreQueryFilters()
                                .AsNoTracking()
                                .Where(s => s.BuildingName == project.Name)
                                .ToListAsync(ct);

                            foreach (var sub in matchingSubmissions)
                            {
                                result.Dependencies.Add(new ArchiveDependencyItemDto
                                {
                                    TargetEntityType = "Candidature Visiteur",
                                    TargetName = sub.FullName,
                                    FieldOrRelation = "Projet de référence demandé",
                                    ActionDescription = "Conservera l'historique texte de la demande",
                                    LocationClue = "Candidatures Visiteurs"
                                });
                            }
                        }
                        break;
                    }

                case "unit":
                    {
                        var unit = await _context.ItemVariants
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .Include(u => u.Project)
                            .FirstOrDefaultAsync(u => u.Id == id, ct);

                        result.Title = unit != null ? $"{unit.Typology} - {unit.Title}" : "Variante / Module";

                        if (unit?.Project != null)
                        {
                            result.Dependencies.Add(new ArchiveDependencyItemDto
                            {
                                TargetEntityType = "Élément Catalogue",
                                TargetName = unit.Project.Name,
                                FieldOrRelation = "Offre parente",
                                ActionDescription = "La variante sera retirée du catalogue de cette offre",
                                LocationClue = $"Gestion Catalogue > {unit.Project.Name}"
                            });
                        }

                        if (unit?.CoverImageMediaAssetId.HasValue == true)
                        {
                            result.Dependencies.Add(new ArchiveDependencyItemDto
                            {
                                TargetEntityType = "Média Lié",
                                TargetName = "Image de couverture",
                                FieldOrRelation = "CoverImageMediaAssetId",
                                ActionDescription = "L'image restera dans la médiathèque mais sera détachée de ce lot",
                                LocationClue = "Médiathèque"
                            });
                        }

                        if (unit?.BlueprintMediaAssetId.HasValue == true)
                        {
                            result.Dependencies.Add(new ArchiveDependencyItemDto
                            {
                                TargetEntityType = "Média Lié",
                                TargetName = "Plan d'architecte",
                                FieldOrRelation = "BlueprintMediaAssetId",
                                ActionDescription = "Le plan restera dans la médiathèque mais sera détaché de ce lot",
                                LocationClue = "Médiathèque"
                            });
                        }
                        break;
                    }

                case "submission":
                    {
                        var sub = await _context.VisitorSubmissions
                            .IgnoreQueryFilters()
                            .AsNoTracking()
                            .Include(s => s.MediaAssets)
                            .ThenInclude(m => m.MediaAsset)
                            .FirstOrDefaultAsync(s => s.Id == id, ct);

                        result.Title = sub != null ? $"{sub.FullName} ({sub.Type})" : "Candidature Visiteur";

                        if (sub != null)
                        {
                            foreach (var att in sub.MediaAssets)
                            {
                                result.Dependencies.Add(new ArchiveDependencyItemDto
                                {
                                    TargetEntityType = "Pièce jointe",
                                    TargetName = att.MediaAsset?.OriginalFileName ?? "Document",
                                    FieldOrRelation = "Pièce jointe de soumission",
                                    ActionDescription = "Sera définitivement supprimée du stockage",
                                    LocationClue = "Candidatures Visiteurs > Pièces jointes"
                                });
                            }
                        }
                        break;
                    }
            }

            result.HasDependencies = result.Dependencies.Count > 0;
            return result;
        }

        public async Task<bool> RestoreItemAsync(string entityType, Guid id, CancellationToken ct = default)
        {
            var type = entityType.Trim().ToLowerInvariant();

            switch (type)
            {
                case "media":
                    var media = await _context.MediaAssets
                        .IgnoreQueryFilters()
                        .FirstOrDefaultAsync(m => m.Id == id, ct);
                    if (media == null) return false;
                    media.IsActive = true;
                    await _context.SaveChangesAsync(ct);
                    return true;

                case "project":
                    var project = await _context.CatalogItems
                        .IgnoreQueryFilters()
                        .Include(p => p.Units)
                        .FirstOrDefaultAsync(p => p.Id == id, ct);
                    if (project == null) return false;

                    project.IsDeleted = false;
                    project.DeletedAt = null;
                    project.DeletedBy = null;

                    // Also restore child units associated with this project
                    foreach (var u in project.Units)
                    {
                        u.IsDeleted = false;
                        u.DeletedAt = null;
                        u.DeletedBy = null;
                    }

                    await _context.SaveChangesAsync(ct);
                    return true;

                case "unit":
                    var unit = await _context.ItemVariants
                        .IgnoreQueryFilters()
                        .Include(u => u.Project)
                        .FirstOrDefaultAsync(u => u.Id == id, ct);
                    if (unit == null) return false;

                    unit.IsDeleted = false;
                    unit.DeletedAt = null;
                    unit.DeletedBy = null;

                    // If parent project is also archived, restore it as well to avoid orphaned units
                    if (unit.Project != null && unit.Project.IsDeleted)
                    {
                        unit.Project.IsDeleted = false;
                        unit.Project.DeletedAt = null;
                        unit.Project.DeletedBy = null;
                    }

                    await _context.SaveChangesAsync(ct);
                    return true;

                case "submission":
                    var sub = await _context.VisitorSubmissions
                        .IgnoreQueryFilters()
                        .FirstOrDefaultAsync(s => s.Id == id, ct);
                    if (sub == null) return false;

                    sub.IsDeleted = false;
                    await _context.SaveChangesAsync(ct);
                    return true;

                default:
                    return false;
            }
        }

        public async Task<bool> PermanentlyDeleteItemAsync(string entityType, Guid id, bool autoDetach = true, CancellationToken ct = default)
        {
            var type = entityType.Trim().ToLowerInvariant();

            switch (type)
            {
                case "media":
                    {
                        var media = await _context.MediaAssets
                            .IgnoreQueryFilters()
                            .FirstOrDefaultAsync(m => m.Id == id, ct);
                        if (media == null) return false;

                        if (autoDetach)
                        {
                            // 1. Unlink from Projects (Hero)
                            var heroProjects = await _context.CatalogItems
                                .IgnoreQueryFilters()
                                .Where(p => p.HeroImageMediaAssetId == id)
                                .ToListAsync(ct);

                            foreach (var p in heroProjects) p.HeroImageMediaAssetId = null;

                            // 2. Remove from Projects (Gallery)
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

                            // 3. Unlink from Units
                            var units = await _context.ItemVariants
                                .IgnoreQueryFilters()
                                .Where(u => u.CoverImageMediaAssetId == id || u.BlueprintMediaAssetId == id)
                                .ToListAsync(ct);

                            foreach (var u in units)
                            {
                                if (u.CoverImageMediaAssetId == id) u.CoverImageMediaAssetId = null;
                                if (u.BlueprintMediaAssetId == id) u.BlueprintMediaAssetId = null;
                            }

                            // 4. Remove from Visitor Submission attachments
                            var vAssets = await _context.VisitorSubmissionMediaAssets
                                .IgnoreQueryFilters()
                                .Where(v => v.MediaAssetId == id)
                                .ToListAsync(ct);

                            if (vAssets.Count > 0)
                            {
                                _context.VisitorSubmissionMediaAssets.RemoveRange(vAssets);
                            }

                            // 5. Clean up from Site Settings if present
                            var idStr = id.ToString();
                            var pathStr = media.Path;

                            var settings = await _context.SystemSettings
                                .Where(s => s.Key.StartsWith("Home.") || s.Key.StartsWith("Locations.") || s.Key.StartsWith("News."))
                                .ToListAsync(ct);

                            foreach (var s in settings)
                            {
                                if (string.IsNullOrEmpty(s.Value)) continue;
                                if (s.Key == "Home.HeroImagesJson" && (s.Value.Contains(idStr) || (!string.IsNullOrEmpty(pathStr) && s.Value.Contains(pathStr))))
                                {
                                    try
                                    {
                                        var list = JsonSerializer.Deserialize<List<string>>(s.Value);
                                        if (list != null)
                                        {
                                            list.RemoveAll(x => x.Contains(idStr) || (!string.IsNullOrEmpty(pathStr) && x.Contains(pathStr)));
                                            s.Value = JsonSerializer.Serialize(list);
                                        }
                                    }
                                    catch { }
                                }
                                else if (s.Key == "Home.AboutImageUrl" && (s.Value.Contains(idStr) || (!string.IsNullOrEmpty(pathStr) && s.Value.Contains(pathStr))))
                                {
                                    s.Value = "/About_Section.webp";
                                }
                                else if (s.Key == "Locations.ImageUrl" && (s.Value.Contains(idStr) || (!string.IsNullOrEmpty(pathStr) && s.Value.Contains(pathStr))))
                                {
                                    s.Value = "/location.webp";
                                }
                            }

                            await _context.SaveChangesAsync(ct);
                        }

                        // 6. Delete physical file (if not external)
                        if (!media.IsExternal && !string.IsNullOrWhiteSpace(media.Path))
                        {
                            try
                            {
                                await _storageResolver.GetProvider(media.ProviderName).DeleteFileAsync(media.Path);
                            }
                            catch (Exception ex)
                            {
                                _logger.LogWarning(ex, "Failed to delete physical file {Path} from storage provider {Provider}.", media.Path, media.ProviderName);
                            }
                        }

                        // 7. Delete record from database
                        _context.MediaAssets.Remove(media);
                        await _context.SaveChangesAsync(ct);
                        return true;
                    }

                case "project":
                    {
                        var project = await _context.CatalogItems
                            .IgnoreQueryFilters()
                            .Include(p => p.Units)
                            .FirstOrDefaultAsync(p => p.Id == id, ct);
                        if (project == null) return false;

                        // Cascade delete child units
                        if (project.Units.Any())
                        {
                            _context.ItemVariants.RemoveRange(project.Units);
                            await _context.SaveChangesAsync(ct);
                        }

                        _context.CatalogItems.Remove(project);
                        await _context.SaveChangesAsync(ct);
                        return true;
                    }

                case "unit":
                    {
                        var unit = await _context.ItemVariants
                            .IgnoreQueryFilters()
                            .FirstOrDefaultAsync(u => u.Id == id, ct);
                        if (unit == null) return false;

                        _context.ItemVariants.Remove(unit);
                        await _context.SaveChangesAsync(ct);
                        return true;
                    }

                case "submission":
                    {
                        var sub = await _context.VisitorSubmissions
                            .IgnoreQueryFilters()
                            .Include(s => s.MediaAssets)
                            .FirstOrDefaultAsync(s => s.Id == id, ct);
                        if (sub == null) return false;

                        // Delete attached files from storage
                        foreach (var att in sub.MediaAssets)
                        {
                            if (att.MediaAssetId.HasValue)
                            {
                                var attMedia = await _context.MediaAssets
                                    .IgnoreQueryFilters()
                                    .FirstOrDefaultAsync(m => m.Id == att.MediaAssetId.Value, ct);

                                if (attMedia != null && !attMedia.IsExternal && !string.IsNullOrWhiteSpace(attMedia.Path))
                                {
                                    try
                                    {
                                        await _storageResolver.GetProvider(attMedia.ProviderName).DeleteFileAsync(attMedia.Path);
                                        _context.MediaAssets.Remove(attMedia);
                                    }
                                    catch { }
                                }
                            }
                        }

                        _context.VisitorSubmissionMediaAssets.RemoveRange(sub.MediaAssets);
                        _context.VisitorSubmissions.Remove(sub);
                        await _context.SaveChangesAsync(ct);
                        return true;
                    }

                default:
                    return false;
            }
        }

        private static string FormatBytes(long bytes)
        {
            if (bytes <= 0) return "0 B";
            string[] sizes = { "B", "Ko", "Mo", "Go" };
            double len = bytes;
            int order = 0;
            while (len >= 1024 && order < sizes.Length - 1)
            {
                order++;
                len /= 1024;
            }
            return $"{len:0.##} {sizes[order]}";
        }
    }
}
