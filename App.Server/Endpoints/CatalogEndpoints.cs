using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Caching.Memory;
using App.Application.DTOs.Catalog;
using App.Application.Interfaces.Catalog;
using App.Application.Security;
using App.Server.Services;

namespace App.Server.Endpoints
{
    public static class CatalogEndpoints
    {
        public static void MapCatalogEndpoints(this IEndpointRouteBuilder routes)
        {
            MapCatalogRoutes(routes, "/api/admin/catalog", "/api/catalog");
            // Backward-compatibility route alias for existing clients
            MapCatalogRoutes(routes, "/api/realestate", "/api/v1/catalog-items");
        }

        private static void MapCatalogRoutes(IEndpointRouteBuilder routes, string adminPrefix, string publicPrefix)
        {
            var adminGroup = routes.MapGroup(adminPrefix)
                                   .RequireAuthorization()
                                   .WithTags("Catalog Management");

            var publicGroup = routes.MapGroup(publicPrefix)
                                    .AllowAnonymous()
                                    .RequireRateLimiting("readOnly")
                                    .WithTags("Public Catalog");

            // ==========================================
            // PUBLIC FRONTEND ENDPOINTS
            // ==========================================

            static string? ResolveLang(HttpContext ctx, string? queryLang)
            {
                var candidate = !string.IsNullOrWhiteSpace(queryLang)
                    ? queryLang
                    : ctx.Request.Headers["X-App-Language"].FirstOrDefault();
                if (string.IsNullOrWhiteSpace(candidate)) return null;
                var normalized = App.Application.DTOs.Settings.SupportedLanguages.Normalize(candidate, string.Empty);
                return string.IsNullOrEmpty(normalized) ? null : normalized;
            }

            // GET /projects or /items
            publicGroup.MapGet("/projects", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] string? location,
                [FromQuery] string? typology,
                [FromQuery] string? status,
                [FromQuery] string? search,
                [FromQuery] string? searchTerm,
                [FromQuery] bool? isFeatured,
                [FromQuery] string? lang,
                [FromQuery] int page = 1,
                [FromQuery] int pageSize = 12,
                CancellationToken ct = default) =>
            {
                var effectiveSearch = !string.IsNullOrWhiteSpace(searchTerm) ? searchTerm : search;
                var filter = new CatalogSearchFilter(location, typology, status, effectiveSearch, isFeatured);
                var result = await service.GetPublicCatalogAsync(page, pageSize, filter, ct, ResolveLang(httpContext, lang));
                return Results.Ok(result);
            })
            .WithName($"GetPublicCatalog_{publicPrefix.Replace("/", "_")}");

            publicGroup.MapGet("/items", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] string? location,
                [FromQuery] string? typology,
                [FromQuery] string? status,
                [FromQuery] string? search,
                [FromQuery] string? searchTerm,
                [FromQuery] bool? isFeatured,
                [FromQuery] string? lang,
                [FromQuery] int page = 1,
                [FromQuery] int pageSize = 12,
                CancellationToken ct = default) =>
            {
                var effectiveSearch = !string.IsNullOrWhiteSpace(searchTerm) ? searchTerm : search;
                var filter = new CatalogSearchFilter(location, typology, status, effectiveSearch, isFeatured);
                var result = await service.GetPublicCatalogAsync(page, pageSize, filter, ct, ResolveLang(httpContext, lang));
                return Results.Ok(result);
            })
            .WithName($"GetPublicItems_{publicPrefix.Replace("/", "_")}");

            // GET /filter-options
            publicGroup.MapGet("/filter-options", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] string? lang,
                CancellationToken ct = default) =>
            {
                var options = await service.GetCatalogFilterOptionsAsync(ct, ResolveLang(httpContext, lang));
                return Results.Ok(options);
            })
            .WithName($"GetCatalogFilterOptions_{publicPrefix.Replace("/", "_")}");

            // GET /featured-projects or /featured-items
            publicGroup.MapGet("/featured-projects", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] int limit = 3,
                [FromQuery] string? lang = null,
                CancellationToken ct = default) =>
            {
                var projects = await service.GetFeaturedProjectsAsync(limit, ct, ResolveLang(httpContext, lang));
                return Results.Ok(projects);
            })
            .WithName($"GetFeaturedProjects_{publicPrefix.Replace("/", "_")}");

            publicGroup.MapGet("/featured-items", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] int limit = 3,
                [FromQuery] string? lang = null,
                CancellationToken ct = default) =>
            {
                var projects = await service.GetFeaturedProjectsAsync(limit, ct, ResolveLang(httpContext, lang));
                return Results.Ok(projects);
            })
            .WithName($"GetFeaturedItems_{publicPrefix.Replace("/", "_")}");

            // GET /projects/{identifier} or /items/{identifier}
            publicGroup.MapGet("/projects/{identifier}", async (
                string identifier,
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] string? lang,
                CancellationToken ct) =>
            {
                var activeLang = ResolveLang(httpContext, lang);
                if (Guid.TryParse(identifier, out var guid))
                {
                    var project = await service.GetProjectDetailsAsync(guid, ct, activeLang);
                    return project is not null ? Results.Ok(project) : Results.NotFound(new { message = "Item not found." });
                }

                var bySlug = await service.GetProjectBySlugAsync(identifier, ct, activeLang);
                return bySlug is not null ? Results.Ok(bySlug) : Results.NotFound(new { message = "Item not found." });
            })
            .WithName($"GetPublicProjectDetails_{publicPrefix.Replace("/", "_")}");

            publicGroup.MapGet("/items/{identifier}", async (
                string identifier,
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] string? lang,
                CancellationToken ct) =>
            {
                var activeLang = ResolveLang(httpContext, lang);
                if (Guid.TryParse(identifier, out var guid))
                {
                    var project = await service.GetProjectDetailsAsync(guid, ct, activeLang);
                    return project is not null ? Results.Ok(project) : Results.NotFound(new { message = "Item not found." });
                }

                var bySlug = await service.GetProjectBySlugAsync(identifier, ct, activeLang);
                return bySlug is not null ? Results.Ok(bySlug) : Results.NotFound(new { message = "Item not found." });
            })
            .WithName($"GetPublicItemDetails_{publicPrefix.Replace("/", "_")}");

            // GET /properties or /variants
            publicGroup.MapGet("/properties", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] int limit = 4,
                [FromQuery] string? lang = null,
                CancellationToken ct = default) =>
            {
                var properties = await service.GetPublicPropertiesAsync(limit, ct, ResolveLang(httpContext, lang));
                return Results.Ok(properties);
            })
            .WithName($"GetPublicPropertiesCatalog_{publicPrefix.Replace("/", "_")}");

            publicGroup.MapGet("/variants", async (
                HttpContext httpContext,
                [FromServices] ICatalogItemService service,
                [FromQuery] int limit = 4,
                [FromQuery] string? lang = null,
                CancellationToken ct = default) =>
            {
                var properties = await service.GetPublicPropertiesAsync(limit, ct, ResolveLang(httpContext, lang));
                return Results.Ok(properties);
            })
            .WithName($"GetPublicVariantsCatalog_{publicPrefix.Replace("/", "_")}");

            // ==========================================
            // ADMIN MANAGEMENT ENDPOINTS
            // ==========================================

            // GET Admin paginated list
            adminGroup.MapGet("", async (
                [FromServices] ICatalogItemService service,
                [FromQuery] int page = 1,
                [FromQuery] int pageSize = 10,
                [FromQuery] string? searchTerm = null,
                CancellationToken ct = default) =>
            {
                var result = await service.GetProjectsPagedAsync(page, pageSize, searchTerm, ct);
                return Results.Ok(result);
            })
            .WithName($"GetAdminCatalog_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.View);

            // GET Admin detail view
            adminGroup.MapGet("/{id:guid}", async (Guid id, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var project = await service.GetProjectDetailsAsync(id, ct);
                return project is not null ? Results.Ok(project) : Results.NotFound(new { message = "Item not found." });
            })
            .WithName($"GetAdminItemDetails_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.View);

            // POST Create
            adminGroup.MapPost("", async ([FromBody] CreateCatalogItemDto request, [FromServices] ICatalogItemService service, [FromServices] IMemoryCache cache, CancellationToken ct) =>
            {
                var created = await service.CreateProjectAsync(request, ct);
                SeoHtmlInjectionHelper.InvalidateCache(cache);
                return Results.Created($"{adminPrefix}/{created.Id}", created);
            })
            .WithName($"CreateCatalogItem_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Create);

            // PUT Update
            adminGroup.MapPut("/{id:guid}", async (Guid id, [FromBody] UpdateCatalogItemDto request, [FromServices] ICatalogItemService service, [FromServices] IMemoryCache cache, CancellationToken ct) =>
            {
                if (id != request.Id) return Results.BadRequest(new { message = "ID mismatch." });

                var updated = await service.UpdateProjectAsync(request, ct);
                if (updated is not null) SeoHtmlInjectionHelper.InvalidateCache(cache);
                return updated is not null ? Results.Ok(updated) : Results.NotFound(new { message = "Item not found." });
            })
            .WithName($"UpdateCatalogItem_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);

            // DELETE
            adminGroup.MapDelete("/{id:guid}", async (Guid id, [FromServices] ICatalogItemService service, [FromServices] IMemoryCache cache, CancellationToken ct) =>
            {
                var result = await service.DeleteProjectAsync(id, ct);
                if (result) SeoHtmlInjectionHelper.InvalidateCache(cache);
                return result ? Results.NoContent() : Results.NotFound();
            })
            .WithName($"DeleteCatalogItem_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Delete);

            // Units/Variants endpoints
            adminGroup.MapPost("/units", async ([FromBody] CreateVariantDto request, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var created = await service.AddUnitAsync(request, ct);
                return Results.Ok(created);
            })
            .WithName($"CreateVariant_Units_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);

            adminGroup.MapPost("/variants", async ([FromBody] CreateVariantDto request, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var created = await service.AddUnitAsync(request, ct);
                return Results.Ok(created);
            })
            .WithName($"CreateVariant_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);

            adminGroup.MapPut("/units/{id:guid}", async (Guid id, [FromBody] UpdateVariantDto request, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var effectiveRequest = request.Id == Guid.Empty ? request with { Id = id } : request;
                if (id != effectiveRequest.Id) return Results.BadRequest(new { message = "ID mismatch." });

                var updated = await service.UpdateUnitAsync(effectiveRequest, ct);
                return updated is not null ? Results.Ok(updated) : Results.NotFound(new { message = "Variant not found." });
            })
            .WithName($"UpdateVariant_Units_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);

            adminGroup.MapPut("/variants/{id:guid}", async (Guid id, [FromBody] UpdateVariantDto request, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var effectiveRequest = request.Id == Guid.Empty ? request with { Id = id } : request;
                if (id != effectiveRequest.Id) return Results.BadRequest(new { message = "ID mismatch." });

                var updated = await service.UpdateUnitAsync(effectiveRequest, ct);
                return updated is not null ? Results.Ok(updated) : Results.NotFound(new { message = "Variant not found." });
            })
            .WithName($"UpdateVariant_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);

            adminGroup.MapDelete("/units/{id:guid}", async (Guid id, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var result = await service.DeleteUnitAsync(id, ct);
                return result ? Results.NoContent() : Results.NotFound();
            })
            .WithName($"DeleteVariant_Units_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);

            adminGroup.MapDelete("/variants/{id:guid}", async (Guid id, [FromServices] ICatalogItemService service, CancellationToken ct) =>
            {
                var result = await service.DeleteUnitAsync(id, ct);
                return result ? Results.NoContent() : Results.NotFound();
            })
            .WithName($"DeleteVariant_{adminPrefix.Replace("/", "_")}")
            .RequireAuthorization(Permissions.Catalog.Edit);
        }
    }
}
