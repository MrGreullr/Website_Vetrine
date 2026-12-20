using App.Application.Common.Models;
using App.Application.DTOs.Auditing;
using App.Application.Interfaces.Auditing;
using App.Application.Security;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using System.Collections.Generic;

namespace App.Server.Endpoints
{
    public static class AuditEndpoints
    {
        public static void MapAuditEndpoints(this IEndpointRouteBuilder routes)
        {
            var group = routes.MapGroup("/api/audits")
                              .RequireAuthorization()
                              .WithTags("Audit Management");

            group.MapGet("/tables", async (IAuditService auditService, CancellationToken ct) =>
            {
                var tables = await auditService.GetAuditableTablesAsync(ct);
                return Results.Ok(tables);
            })
            .WithName("GetAuditableTables")
            .RequireAuthorization(Permissions.Audits.View)
            .Produces<Dictionary<string, string>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            group.MapPost("/search", async ([FromBody] AuditFilterDto filter, IAuditService auditService, CancellationToken ct) =>
            {
                var audits = await auditService.GetSystemAuditsAsync(filter, ct);
                return Results.Ok(audits);
            })
            .WithName("GetSystemAudits")
            .RequireAuthorization(Permissions.Audits.View)
            .Produces<PagedResult<AuditTrailDto>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            group.MapGet("/history/{tableName}/{primaryKey}", async (string tableName, string primaryKey, IAuditService auditService, CancellationToken ct) =>
            {
                var history = await auditService.GetEntityHistoryAsync(tableName, primaryKey, ct);
                return Results.Ok(history);
            })
            .WithName("GetEntityHistory")
            .RequireAuthorization(Permissions.Audits.View)
            .Produces<List<AuditTrailDto>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // =====================================================================
            // SECURITY & DATA AUDIT LEDGERS (ISO/IEC 27001 SHA-256 HASH CHAINING)
            // =====================================================================

            group.MapPost("/security-ledger", async (
                [FromBody] SecurityLedgerFilterDto filter,
                ISecurityAuditService securityAuditService,
                CancellationToken ct) =>
            {
                var ledger = await securityAuditService.GetSecurityLedgerAsync(filter, ct);
                return Results.Ok(ledger);
            })
            .WithName("GetSecurityLedger")
            .RequireAuthorization(Permissions.Audits.View)
            .Produces<PagedResult<SecurityLedgerEntryDto>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            group.MapGet("/security-ledger/verify", async (
                ISecurityAuditService securityAuditService,
                CancellationToken ct) =>
            {
                var verification = await securityAuditService.VerifyLedgerIntegrityAsync(ct);
                return Results.Ok(verification);
            })
            .WithName("VerifySecurityLedgerIntegrity")
            .RequireAuthorization(Permissions.Audits.View)
            .Produces<SecurityLedgerVerificationDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            group.MapGet("/data-ledger/verify", async (
                IAuditService auditService,
                CancellationToken ct) =>
            {
                var verification = await auditService.VerifyDataLedgerIntegrityAsync(ct);
                return Results.Ok(verification);
            })
            .WithName("VerifyDataLedgerIntegrity")
            .RequireAuthorization(Permissions.Audits.View)
            .Produces<DataLedgerVerificationDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

            // =====================================================================
            // RETENTION & PURGE GOVERNANCE
            // =====================================================================

            group.MapPost("/purge/preview", async ([FromBody] PurgeAuditsRequest request, IAuditService auditService, CancellationToken ct) =>
            {
                var preview = await auditService.GetPurgePreviewAsync(request, ct);
                return Results.Ok(preview);
            })
            .WithName("GetAuditPurgePreview")
            .RequireAuthorization(policy => policy.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") || ctx.User.HasClaim("Permission", Permissions.Audits.Delete)))
            .Produces<PurgeAuditsPreviewDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

            group.MapPost("/purge", async ([FromBody] PurgeAuditsRequest request, IAuditService auditService, CancellationToken ct) =>
            {
                var result = await auditService.PurgeAuditsAsync(request, ct);
                return Results.Ok(result);
            })
            .WithName("PurgeAudits")
            .RequireAuthorization(policy => policy.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") || ctx.User.HasClaim("Permission", Permissions.Audits.Delete)))
            .Produces<PurgeAuditsResultDto>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        }
    }
}
