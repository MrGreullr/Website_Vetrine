using App.Application.Interfaces.Caching;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Memory;
using System.Security.Claims;

namespace App.Infrastructure.Security
{
    /// <summary>
    /// Evaluates if the current user possesses the required permission.
    /// Highly optimized using IMemoryCache to prevent database flooding on every API request.
    /// </summary>
    public class PermissionAuthorizationHandler : AuthorizationHandler<PermissionRequirement>
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IMemoryCache _memoryCache;
        private readonly ICacheInvalidator _cacheInvalidator;

        public PermissionAuthorizationHandler(
            UserManager<ApplicationUser> userManager,
            RoleManager<ApplicationRole> roleManager,
            IMemoryCache memoryCache,
            ICacheInvalidator cacheInvalidator)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _memoryCache = memoryCache;
            _cacheInvalidator = cacheInvalidator;
        }

        protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, PermissionRequirement requirement)
        {
            if (context.User == null || !context.User.Identity!.IsAuthenticated)
                return;

            var userId = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? context.User.FindFirst("sub")?.Value;
            if (userId == null) return;

            var cacheKey = CacheKeys.UserPermissions(userId);
            if (!_memoryCache.TryGetValue(cacheKey, out List<string>? userPermissions))
            {
                var user = await _userManager.FindByIdAsync(userId);
                if (user == null || !user.IsActive) return;

                userPermissions = new List<string>();
                var roles = await _userManager.GetRolesAsync(user);

                foreach (var roleName in roles)
                {
                    var role = await _roleManager.FindByNameAsync(roleName);
                    if (role != null)
                    {
                        var roleClaims = await _roleManager.GetClaimsAsync(role);
                        userPermissions.AddRange(roleClaims.Where(c => c.Type == "Permission").Select(c => c.Value));
                    }
                }

                userPermissions = userPermissions.Distinct().ToList();
                _memoryCache.Set(cacheKey, userPermissions, TimeSpan.FromMinutes(5));
                _cacheInvalidator.TrackKey(cacheKey);
            }

            if (userPermissions != null && userPermissions.Contains(requirement.Permission))
            {
                context.Succeed(requirement);
            }
        }
    }
}