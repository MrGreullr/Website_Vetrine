using App.Application.DTOs.Auth;
using App.Application.Interfaces.Auditing;
using App.Application.Interfaces.Auth;
using App.Application.Security;

namespace App.Server.Endpoints
{
    public static class UserEndpoints
    {
        public static void MapUserEndpoints(this IEndpointRouteBuilder routes)
        {
            var group = routes.MapGroup("/api/users")
                              .RequireAuthorization()
                              .WithTags("User Management");

            group.MapGet("/", async (IUserService userService) =>
            {
                var users = await userService.GetAllUsersAsync();
                return Results.Ok(users);
            })
            .WithName("GetAllUsers")
            .RequireAuthorization(Permissions.Users.View);

            group.MapGet("/{id:guid}", async (Guid id, IUserService userService) =>
            {
                var user = await userService.GetUserByIdAsync(id);
                return user is not null ? Results.Ok(user) : Results.NotFound();
            })
            .WithName("GetUserById")
            .RequireAuthorization(Permissions.Users.View);

            group.MapPost("/", async (CreateUserDto dto, IUserService userService, ISecurityAuditService securityAudit) =>
            {
                var user = await userService.CreateUserAsync(dto);
                await securityAudit.LogSecurityEventAsync(
                    "UserProvisioned",
                    user.Id,
                    user.Email,
                    true,
                    $"Roles: {string.Join(", ", user.Roles)}");
                return Results.Created($"/api/users/{user.Id}", user);
            })
            .WithName("CreateUser")
            .RequireAuthorization(Permissions.Users.Create);

            group.MapPut("/{id:guid}", async (Guid id, UpdateUserProfileDto dto, IUserService userService) =>
            {
                await userService.UpdateUserAsync(id, dto);
                return Results.NoContent();
            })
            .WithName("UpdateUser")
            .RequireAuthorization(Permissions.Users.Edit);

            group.MapDelete("/{id:guid}", async (Guid id, IUserService userService, ISecurityAuditService securityAudit) =>
            {
                var target = await userService.GetUserByIdAsync(id);
                await userService.DeleteUserAsync(id);
                await securityAudit.LogSecurityEventAsync(
                    "UserDeleted",
                    id,
                    target?.Email,
                    true);
                return Results.NoContent();
            })
            .WithName("DeleteUser")
            .RequireAuthorization(Permissions.Users.Delete);

            group.MapPut("/{id:guid}/roles", async (Guid id, UpdateUserRolesDto dto, IUserService userService, ISecurityAuditService securityAudit, ICurrentUserService currentUser) =>
            {
                await userService.UpdateUserRolesAsync(id, dto);
                await securityAudit.LogPermissionChangeAsync(
                    grantorId: currentUser.UserId ?? Guid.Empty,
                    targetUserId: id,
                    permission: string.Join(", ", dto.Roles),
                    granted: true);
                return Results.NoContent();
            })
            .WithName("UpdateUserRoles")
            .RequireAuthorization(policy => policy.RequireAssertion(ctx =>
                ctx.User.IsInRole("Admin") ||
                ctx.User.HasClaim("Permission", Permissions.Roles.Edit) ||
                ctx.User.HasClaim("Permission", Permissions.Users.Edit)));

            group.MapPut("/{id:guid}/status", async (Guid id, UpdateUserStatusDto dto, IUserService userService, ISecurityAuditService securityAudit) =>
            {
                var target = await userService.GetUserByIdAsync(id);
                await userService.UpdateUserStatusAsync(id, dto);
                await securityAudit.LogSecurityEventAsync(
                    dto.IsActive ? "AccountActivated" : "AccountSuspended",
                    id,
                    target?.Email,
                    true);
                return Results.NoContent();
            })
            .WithName("UpdateUserStatus")
            .RequireAuthorization(Permissions.Users.Edit);

            group.MapPut("/{id:guid}/timeout", async (Guid id, SetUserTimeoutDto dto, IUserService userService, ISecurityAuditService securityAudit) =>
            {
                var target = await userService.GetUserByIdAsync(id);
                await userService.SetUserTimeoutAsync(id, dto);
                await securityAudit.LogSecurityEventAsync(
                    dto.LockoutEnd.HasValue ? "AccountLockedOut" : "AccountLockoutCleared",
                    id,
                    target?.Email,
                    true,
                    dto.LockoutEnd.HasValue ? $"Restricted until {dto.LockoutEnd:O}" : "Restriction lifted");
                return Results.NoContent();
            })
            .WithName("SetUserTimeout")
            .RequireAuthorization(Permissions.Users.Edit);

            // Admin: Manage Hardware Tokens across users
            group.MapGet("/admin/hardware-tokens", async (IUserService userService) =>
            {
                var tokens = await userService.GetAllHardwareTokensAsync();
                return Results.Ok(tokens);
            })
            .WithName("AdminGetAllHardwareTokens")
            .RequireAuthorization(Permissions.Users.View);

            group.MapDelete("/admin/{id:guid}/hardware-token", async (Guid id, IUserService userService, ISecurityAuditService securityAudit) =>
            {
                var target = await userService.GetUserByIdAsync(id);
                await userService.AdminUnregisterHardwareTokenAsync(id);
                await securityAudit.LogSecurityEventAsync(
                    "AdminHardwareTokenUnbound",
                    id,
                    target?.Email,
                    true,
                    "Hardware security key unbound by administrator.");
                return Results.Ok(new { message = "Hardware token unbound by administrator." });
            })
            .WithName("AdminUnregisterHardwareToken")
            .RequireAuthorization(Permissions.Users.Edit);

            // Admin: Manage Active Sessions across users
            group.MapGet("/admin/active-sessions", async (
                HttpContext httpContext,
                ICurrentUserService currentUser,
                IUserService userService) =>
            {
                var ip = httpContext.Connection.RemoteIpAddress?.ToString();
                var ua = httpContext.Request.Headers.UserAgent.ToString();
                var currentUserId = currentUser.UserId ?? Guid.Empty;
                var sessions = await userService.GetAllActiveSessionsAsync(currentUserId, ip, ua);
                return Results.Ok(sessions);
            })
            .WithName("AdminGetAllActiveSessions")
            .RequireAuthorization(Permissions.Users.View);

            group.MapDelete("/admin/{id:guid}/sessions/{sessionId}", async (Guid id, string sessionId, IUserService userService) =>
            {
                await userService.AdminRevokeSessionAsync(id, sessionId);
                return Results.Ok(new { message = "Session revoked by administrator." });
            })
            .WithName("AdminRevokeSession")
            .RequireAuthorization(Permissions.Users.Edit);
        }
    }
}
