using App.Application.DTOs.Auth;
using App.Application.Interfaces.Auth;
using App.Application.Security; // Added for Permissions class

namespace App.Server.Endpoints
{
    public static class RoleEndpoints
    {
        public static void MapRoleEndpoints(this IEndpointRouteBuilder routes)
        {
            var group = routes.MapGroup("/api/roles")
                              .RequireAuthorization()
                              .WithTags("Role Management");

            group.MapGet("/", async (IRoleService roleService) =>
            {
                return Results.Ok(await roleService.GetAllRolesAsync());
            })
            .RequireAuthorization(Permissions.Roles.View);

            group.MapPost("/", async (CreateRoleDto dto, IRoleService roleService) =>
            {
                var role = await roleService.CreateRoleAsync(dto);
                return Results.Created($"/api/roles/{role.Id}", role);
            })
            .RequireAuthorization(Permissions.Roles.Create);

            group.MapPut("/{id:guid}", async (Guid id, UpdateRoleDto dto, IRoleService roleService) =>
            {
                await roleService.UpdateRoleAsync(id, dto);
                return Results.NoContent();
            })
            .RequireAuthorization(Permissions.Roles.Edit);

            group.MapDelete("/{id:guid}", async (Guid id, IRoleService roleService) =>
            {
                await roleService.DeleteRoleAsync(id);
                return Results.NoContent();
            })
            .RequireAuthorization(Permissions.Roles.Delete);

            // --- Granular Permission Mappings ---

            group.MapGet("/{id:guid}/permissions", async (Guid id, IRoleService roleService) =>
            {
                var rolePermissions = await roleService.GetRolePermissionsAsync(id);
                return Results.Ok(rolePermissions);
            })
            .WithName("GetRolePermissions")
            .RequireAuthorization(Permissions.Roles.View);

            group.MapPut("/{id:guid}/permissions", async (Guid id, UpdateRolePermissionsDto dto, IRoleService roleService) =>
            {
                await roleService.UpdateRolePermissionsAsync(id, dto);
                return Results.NoContent();
            })
            .WithName("UpdateRolePermissions")
            .RequireAuthorization(Permissions.Roles.Edit);

            group.MapGet("/permissions", async (IRoleService roleService) =>
            {
                var available = await roleService.GetAllAvailablePermissionsAsync();
                return Results.Ok(available);
            })
            .WithName("GetAllAvailablePermissions")
            .RequireAuthorization(Permissions.Roles.View);
        }
    }
}
