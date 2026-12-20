using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using System;
using System.IO;
using System.Linq;
using System.Threading;
using App.Application.Common.Models;
using App.Application.DTOs.VisitorSubmissions;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.VisitorSubmissions;
using App.Application.Security;
using App.Domain.Entities;

namespace App.Infrastructure.Endpoints;

public static class VisitorSubmissionEndpoints
{
    private static readonly string[] AllowedExtensions = { ".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png", ".webp" };
    private const long MaxAttachmentSizeBytes = 10 * 1024 * 1024; // 10 MB limit

    public static void MapVisitorSubmissionEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/submissions").WithTags("Visitor Submissions");

        // 1. Public Endpoint: Create Visitor Submission
        group.MapPost("", async (
            [FromBody] CreateVisitorSubmissionDto dto,
            HttpContext httpContext,
            IVisitorSubmissionService service,
            CancellationToken ct) =>
        {
            try
            {
                // SEC-03: Safe IP extraction using connection RemoteIpAddress resolved via trusted proxies
                var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

                var userAgent = httpContext.Request.Headers.UserAgent.ToString();

                var result = await service.CreateSubmissionAsync(dto, ip, userAgent, ct);
                return Results.Created($"/api/submissions/{result.Id}", result);
            }
            catch (ArgumentException ex)
            {
                return Results.Problem(
                    detail: ex.Message,
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Validation Error"
                );
            }
        })
        .Produces<VisitorSubmissionDto>(StatusCodes.Status201Created)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .AllowAnonymous()
        .DisableAntiforgery()
        .RequireRateLimiting("fixed");

        // 2. Public Endpoint: Anonymous Attachment Upload 
        // Inside VisitorSubmissionEndpoints.cs -> MapPost("/media/upload")

        group.MapPost("/media/upload", async (
            [FromForm] IFormFile file,
            [FromServices] IMediaCommandService mediaService,
            CancellationToken ct) =>
        {
            if (file == null || file.Length == 0)
                return Results.BadRequest(new { message = "No file uploaded." });

            if (file.Length > MaxAttachmentSizeBytes)
                return Results.BadRequest(new { message = "File size exceeds the 10 MB limit." });

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(ext))
                return Results.BadRequest(new { message = "File type not supported." });

            // NEW: File Signature (Magic Byte) Validation
            var allowedSignatures = new Dictionary<string, List<byte[]>>
    {
        { ".jpg", new() { new byte[] { 0xFF, 0xD8, 0xFF } } },
        { ".jpeg", new() { new byte[] { 0xFF, 0xD8, 0xFF } } },
        { ".png", new() { new byte[] { 0x89, 0x50, 0x4E, 0x47 } } },
        { ".pdf", new() { new byte[] { 0x25, 0x50, 0x44, 0x46 } } },
        { ".doc", new() { new byte[] { 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1 } } },
        { ".docx", new() { new byte[] { 0x50, 0x4B, 0x03, 0x04 } } }
    };

            await using var stream = file.OpenReadStream();

            var header = new byte[8];
            var bytesRead = await stream.ReadAsync(header.AsMemory(0, header.Length), ct);
            if (stream.CanSeek) stream.Position = 0;

            bool isValidSignature = false;
            if (ext == ".webp" && bytesRead >= 8)
            {
                isValidSignature = header.Take(4).SequenceEqual(new byte[] { 0x52, 0x49, 0x46, 0x46 }); // "RIFF"
            }
            else if (bytesRead > 0 && allowedSignatures.TryGetValue(ext, out var signatures))
            {
                isValidSignature = signatures.Any(sig => header.Take(sig.Length).SequenceEqual(sig));
            }

            if (!isValidSignature)
                return Results.BadRequest(new { message = "File content does not match the file extension." });

            // Proceed with safe upload...
            var safeFileName = Path.GetFileName(file.FileName);
            try
            {
                var asset = await mediaService.UploadFileAsync(
                    fileStream: stream,
                    fileName: safeFileName,
                    contentType: file.ContentType,
                    moduleContext: "VisitorSubmissions",
                    ct: ct
                );

                return Results.Ok(asset);
            }
            catch (InvalidOperationException ex)
            {
                return Results.BadRequest(new { message = ex.Message });
            }
        })
        .Produces<MediaAsset>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .AllowAnonymous()
        .DisableAntiforgery()
        .RequireRateLimiting("fixed");

        // 3. Authorized Endpoint: Cleanup Unattached Media
        group.MapDelete("/media/{id:guid}", async (
            Guid id,
            IVisitorSubmissionService service,
            CancellationToken ct) =>
        {
            try
            {
                await service.DeleteMediaAsync(id, ct);
                return Results.NoContent();
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
            catch (InvalidOperationException ex)
            {
                return Results.Conflict(new { message = ex.Message });
            }
        })
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status409Conflict)
        .RequireAuthorization(Permissions.VisitorSubmissions.Delete)
        .RequireRateLimiting("writeOnly");

        // 4. Admin Endpoints: Require Authorization
        group.MapGet("/", async (
            [AsParameters] VisitorSubmissionPagedRequest request,
            IVisitorSubmissionService service,
            CancellationToken ct) =>
        {
            var result = await service.GetPagedAsync(request, ct);
            return Results.Ok(result);
        })
        .Produces<PagedResult<VisitorSubmissionDto>>(StatusCodes.Status200OK)
        .RequireAuthorization(Permissions.VisitorSubmissions.View);

        group.MapGet("/{id:guid}", async (
            Guid id,
            IVisitorSubmissionService service,
            CancellationToken ct) =>
        {
            var item = await service.GetByIdAsync(id, ct);
            return item is not null ? Results.Ok(item) : Results.NotFound();
        })
        .Produces<VisitorSubmissionDto>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status404NotFound)
        .RequireAuthorization(Permissions.VisitorSubmissions.View);

        group.MapPatch("/{id}/status", async (
            Guid id,
            [FromBody] UpdateSubmissionStatusDto dto,
            IVisitorSubmissionService service,
            CancellationToken ct) =>
        {
            try
            {
                var result = await service.UpdateStatusAsync(id, dto, ct);
                return result != null ? Results.Ok(result) : Results.NotFound();
            }
            catch (InvalidOperationException ex)
            {
                // Catches the state machine "Cannot transition..." error and concurrency errors
                return Results.Conflict(new { message = ex.Message });
            }
        })
        .Produces<VisitorSubmissionDto>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status404NotFound)
        .RequireAuthorization(Permissions.VisitorSubmissions.Edit);

        group.MapDelete("/{id:guid}", async (
            Guid id,
            IVisitorSubmissionService service,
            CancellationToken ct) =>
        {
            var success = await service.DeleteAsync(id, ct);
            return success ? Results.NoContent() : Results.NotFound();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound)
        .RequireAuthorization(Permissions.VisitorSubmissions.Delete);
    }
}