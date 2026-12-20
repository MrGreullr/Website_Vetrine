using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using System;
using System.Threading;
using App.Application.DTOs.Archive;
using App.Application.Interfaces.Archive;

namespace App.Server.Endpoints
{
    public static class ArchiveEndpoints
    {
        public static void MapArchiveEndpoints(this IEndpointRouteBuilder app)
        {
            var group = app.MapGroup("/api/archive")
                           .RequireAuthorization(policy => policy.RequireRole("Admin"))
                           .WithTags("Global Platform Archive");

            // 1. Get Archive Counts (Summary per entity type)
            group.MapGet("/counts", async (
                [FromServices] IArchiveService archiveService,
                CancellationToken ct) =>
            {
                var counts = await archiveService.GetArchiveCountsAsync(ct);
                return Results.Ok(counts);
            })
            .WithName("GetArchiveCounts");

            // 2. Get Paginated Archived Items
            group.MapGet("", async (
                [AsParameters] GetArchivedItemsRequest request,
                [FromServices] IArchiveService archiveService,
                CancellationToken ct) =>
            {
                var result = await archiveService.GetArchivedItemsAsync(request, ct);
                return Results.Ok(result);
            })
            .WithName("GetArchivedItems");

            // 3. Get Dependency and Usage Breakdown
            group.MapGet("/{entityType}/{id:guid}/dependencies", async (
                string entityType,
                Guid id,
                [FromServices] IArchiveService archiveService,
                CancellationToken ct) =>
            {
                var details = await archiveService.GetUsageDetailsAsync(entityType, id, ct);
                return Results.Ok(details);
            })
            .WithName("GetArchivedItemDependencies");

            // 4. Restore Item
            group.MapPost("/{entityType}/{id:guid}/restore", async (
                string entityType,
                Guid id,
                [FromServices] IArchiveService archiveService,
                CancellationToken ct) =>
            {
                try
                {
                    var success = await archiveService.RestoreItemAsync(entityType, id, ct);
                    return success
                        ? Results.Ok(new { success = true, message = "L'élément a été restauré avec succès." })
                        : Results.NotFound(new { message = "Élément introuvable dans les archives." });
                }
                catch (Exception ex)
                {
                    return Results.BadRequest(new { message = ex.Message });
                }
            })
            .WithName("RestoreArchivedItem")
            .RequireRateLimiting("writeOnly");

            // 5. Permanently Delete Item (with optional auto-detach)
            group.MapDelete("/{entityType}/{id:guid}/permanent", async (
                string entityType,
                Guid id,
                [FromServices] IArchiveService archiveService,
                [FromQuery] bool? autoDetach = true,
                CancellationToken ct = default) =>
            {
                try
                {
                    var success = await archiveService.PermanentlyDeleteItemAsync(entityType, id, autoDetach ?? true, ct);
                    return success
                        ? Results.NoContent()
                        : Results.NotFound(new { message = "Élément introuvable dans les archives." });
                }
                catch (Exception ex)
                {
                    return Results.BadRequest(new { message = ex.Message });
                }
            })
            .WithName("PermanentlyDeleteArchivedItem")
            .RequireRateLimiting("writeOnly");
        }
    }
}
