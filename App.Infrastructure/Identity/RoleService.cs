using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Caching;
using App.Application.Security;
using App.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using System.Security.Claims;

namespace App.Infrastructure.Identity
{
    public class RoleService : IRoleService
    {
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IMemoryCache _memoryCache;
        private readonly ICacheInvalidator _cacheInvalidator;
        private readonly ApplicationDbContext? _dbContext;

        public RoleService(
            RoleManager<ApplicationRole> roleManager,
            IMemoryCache memoryCache,
            ICacheInvalidator cacheInvalidator,
            ApplicationDbContext? dbContext = null)
        {
            _roleManager = roleManager;
            _memoryCache = memoryCache;
            _cacheInvalidator = cacheInvalidator;
            _dbContext = dbContext;
        }

        public async Task<IEnumerable<RoleDto>> GetAllRolesAsync()
        {
            var roles = await _roleManager.Roles.ToListAsync();
            return roles.Select(r => new RoleDto(r.Id, r.Name!, r.IsSystemRole));
        }

        public async Task<RoleDto> CreateRoleAsync(CreateRoleDto request)
        {
            if (await _roleManager.RoleExistsAsync(request.Name))
                throw new ConflictException("Role already exists.");

            var role = new ApplicationRole
            {
                Name = request.Name,
                NormalizedName = request.Name.ToUpper(),
                IsSystemRole = false
            };

            var result = await _roleManager.CreateAsync(role);
            if (!result.Succeeded)
                throw new ValidationException("Failed to create role.");

            return new RoleDto(role.Id, role.Name, role.IsSystemRole);
        }

        public async Task UpdateRoleAsync(Guid roleId, UpdateRoleDto request)
        {
            var role = await _roleManager.FindByIdAsync(roleId.ToString());
            if (role == null)
                throw new NotFoundException("Role not found.");

            if (role.IsSystemRole)
                throw new ValidationException("Cannot rename core system roles.");

            role.Name = request.Name;
            role.NormalizedName = request.Name.ToUpper();

            var result = await _roleManager.UpdateAsync(role);
            if (!result.Succeeded)
                throw new ValidationException("Failed to update role.");
        }

        public async Task DeleteRoleAsync(Guid roleId)
        {
            var role = await _roleManager.FindByIdAsync(roleId.ToString());
            if (role == null)
                throw new NotFoundException("Role not found.");

            if (role.IsSystemRole)
                throw new ValidationException("Cannot delete core system roles.");

            var result = await _roleManager.DeleteAsync(role);
            if (!result.Succeeded)
                throw new ValidationException("Failed to delete role.");
        }

        public async Task<RolePermissionsDto> GetRolePermissionsAsync(Guid roleId)
        {
            var role = await _roleManager.FindByIdAsync(roleId.ToString());
            if (role == null)
                throw new NotFoundException("Role not found.");

            if (string.Equals(role.Name, "Admin", StringComparison.OrdinalIgnoreCase))
            {
                return new RolePermissionsDto(role.Id, role.Name!, Permissions.GetAllFlatPermissions());
            }

            var claims = await _roleManager.GetClaimsAsync(role);
            var permissions = claims.Where(c => c.Type == "Permission").Select(c => c.Value).ToList();

            return new RolePermissionsDto(role.Id, role.Name!, permissions);
        }

        public async Task UpdateRolePermissionsAsync(Guid roleId, UpdateRolePermissionsDto request)
        {
            var role = await _roleManager.FindByIdAsync(roleId.ToString());
            if (role == null)
                throw new NotFoundException("Role not found.");

            if (role.Name == "Admin")
                throw new ValidationException("The core Admin role permissions are system-locked and cannot be modified.");

            var flatSystemPermissions = Permissions.GetAllFlatPermissions();
            foreach (var incomingPerm in request.Permissions)
            {
                if (!flatSystemPermissions.Contains(incomingPerm))
                {
                    throw new ValidationException($"Invalid permission argument: '{incomingPerm}' is not registered on the platform.");
                }
            }

            var modules = request.Permissions
                .Where(p => p.StartsWith("Permissions.") && p.Split('.').Length >= 3)
                .Select(p => p.Split('.')[1])
                .Distinct();

            foreach (var module in modules)
            {
                var modulePerms = request.Permissions.Where(p => p.StartsWith($"Permissions.{module}.")).ToList();
                var viewPerm = $"Permissions.{module}.View";

                if (modulePerms.Any(p => p != viewPerm) && !request.Permissions.Contains(viewPerm))
                {
                    throw new ValidationException($"Permission validation failed: Cannot assign modifier permissions for '{module}' without the '{viewPerm}' permission. You cannot modify what you cannot see.");
                }
            }

            async Task MutateClaimsAsync()
            {
                var currentClaims = await _roleManager.GetClaimsAsync(role);
                var currentPermissionClaims = currentClaims.Where(c => c.Type == "Permission");
                foreach (var claim in currentPermissionClaims)
                {
                    await _roleManager.RemoveClaimAsync(role, claim);
                }

                foreach (var perm in request.Permissions)
                {
                    await _roleManager.AddClaimAsync(role, new Claim("Permission", perm));
                }
            }

            if (_dbContext != null && _dbContext.Database.IsRelational())
            {
                var strategy = _dbContext.Database.CreateExecutionStrategy();
                await strategy.ExecuteAsync(async () =>
                {
                    using var transaction = await _dbContext.Database.BeginTransactionAsync();
                    try
                    {
                        await MutateClaimsAsync();
                        await transaction.CommitAsync();
                    }
                    catch
                    {
                        await transaction.RollbackAsync();
                        throw;
                    }
                });
            }
            else
            {
                await MutateClaimsAsync();
            }

            // Targeted invalidation: only evict permission caches, not the entire memory cache
            _cacheInvalidator.InvalidateAllPermissions();
        }

        public Task<Dictionary<string, List<string>>> GetAllAvailablePermissionsAsync()
        {
            var grouped = Permissions.GetAllGroupedPermissions();
            return Task.FromResult(grouped);
        }
    }
}
