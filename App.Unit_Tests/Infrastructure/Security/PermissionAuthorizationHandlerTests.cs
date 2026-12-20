using App.Application.Interfaces.Caching; // Added using directive
using App.Infrastructure.Identity;
using App.Infrastructure.Security;
using FluentAssertions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Memory;
using NSubstitute;
using System.Security.Claims;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Security
{
    public class PermissionAuthorizationHandlerTests
    {
        private readonly UserManager<ApplicationUser> _userManagerMock;
        private readonly RoleManager<ApplicationRole> _roleManagerMock;
        private readonly IMemoryCache _memoryCache;
        private readonly ICacheInvalidator _cacheInvalidator; // Added Mock
        private readonly PermissionAuthorizationHandler _handler;

        public PermissionAuthorizationHandlerTests()
        {
            var userStore = Substitute.For<IUserStore<ApplicationUser>>();
            _userManagerMock = Substitute.For<UserManager<ApplicationUser>>(userStore, null, null, null, null, null, null, null, null);

            var roleStore = Substitute.For<IRoleStore<ApplicationRole>>();
            _roleManagerMock = Substitute.For<RoleManager<ApplicationRole>>(roleStore, null, null, null, null);

            _memoryCache = new MemoryCache(new MemoryCacheOptions());
            _cacheInvalidator = Substitute.For<ICacheInvalidator>(); // Instantiated Mock

            // Added mock to constructor
            _handler = new PermissionAuthorizationHandler(_userManagerMock, _roleManagerMock, _memoryCache, _cacheInvalidator);
        }

        private static ClaimsPrincipal CreateAuthenticatedUser(string userId)
        {
            return new ClaimsPrincipal(new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId)
            }, "TestAuthType"));
        }

        private static AuthorizationHandlerContext CreateAuthContext(ClaimsPrincipal user, string permission)
        {
            var requirement = new PermissionRequirement(permission);
            return new AuthorizationHandlerContext(new[] { requirement }, user, null);
        }

        [Fact]
        public async Task HandleRequirementAsync_UnauthenticatedUser_DoesNotSucceed()
        {
            // Arrange
            var user = new ClaimsPrincipal(new ClaimsIdentity()); // not authenticated
            var authContext = CreateAuthContext(user, "Permissions.Users.View");

            // Act
            await _handler.HandleAsync(authContext);

            // Assert
            authContext.HasSucceeded.Should().BeFalse();
        }

        [Fact]
        public async Task HandleRequirementAsync_UserWithMatchingPermission_Succeeds()
        {
            // Arrange
            var userId = Guid.NewGuid().ToString();
            var user = CreateAuthenticatedUser(userId);
            var authContext = CreateAuthContext(user, "Permissions.Users.View");

            var appUser = new ApplicationUser { Id = Guid.Parse(userId), IsActive = true };
            _userManagerMock.FindByIdAsync(userId).Returns(appUser);
            _userManagerMock.GetRolesAsync(appUser).Returns(new List<string> { "Admin" });

            var adminRole = new ApplicationRole { Name = "Admin" };
            _roleManagerMock.FindByNameAsync("Admin").Returns(adminRole);
            _roleManagerMock.GetClaimsAsync(adminRole).Returns(new List<Claim>
            {
                new Claim("Permission", "Permissions.Users.View")
            });

            // Act
            await _handler.HandleAsync(authContext);

            // Assert
            authContext.HasSucceeded.Should().BeTrue();
            _cacheInvalidator.Received(1).TrackKey(Arg.Any<string>()); // Verify interaction
        }

        [Fact]
        public async Task HandleRequirementAsync_UserWithoutMatchingPermission_DoesNotSucceed()
        {
            // Arrange
            var userId = Guid.NewGuid().ToString();
            var user = CreateAuthenticatedUser(userId);
            var authContext = CreateAuthContext(user, "Permissions.Users.Delete");

            var appUser = new ApplicationUser { Id = Guid.Parse(userId), IsActive = true };
            _userManagerMock.FindByIdAsync(userId).Returns(appUser);
            _userManagerMock.GetRolesAsync(appUser).Returns(new List<string> { "User" });

            var userRole = new ApplicationRole { Name = "User" };
            _roleManagerMock.FindByNameAsync("User").Returns(userRole);
            _roleManagerMock.GetClaimsAsync(userRole).Returns(new List<Claim>
            {
                new Claim("Permission", "Permissions.Users.View")
            });

            // Act
            await _handler.HandleAsync(authContext);

            // Assert
            authContext.HasSucceeded.Should().BeFalse();
        }

        [Fact]
        public async Task HandleRequirementAsync_InactiveUser_DoesNotSucceed()
        {
            // Arrange
            var userId = Guid.NewGuid().ToString();
            var user = CreateAuthenticatedUser(userId);
            var authContext = CreateAuthContext(user, "Permissions.Users.View");

            var appUser = new ApplicationUser { Id = Guid.Parse(userId), IsActive = false };
            _userManagerMock.FindByIdAsync(userId).Returns(appUser);

            // Act
            await _handler.HandleAsync(authContext);

            // Assert
            authContext.HasSucceeded.Should().BeFalse();
        }

        [Fact]
        public async Task HandleRequirementAsync_CachesPermissions_ForFiveMinutes_SecondCallUsesCache()
        {
            // Arrange
            var userId = Guid.NewGuid().ToString();
            var user = CreateAuthenticatedUser(userId);
            var authContext1 = CreateAuthContext(user, "Permissions.Users.View");

            var appUser = new ApplicationUser { Id = Guid.Parse(userId), IsActive = true };
            _userManagerMock.FindByIdAsync(userId).Returns(appUser);
            _userManagerMock.GetRolesAsync(appUser).Returns(new List<string> { "Admin" });

            var adminRole = new ApplicationRole { Name = "Admin" };
            _roleManagerMock.FindByNameAsync("Admin").Returns(adminRole);
            _roleManagerMock.GetClaimsAsync(adminRole).Returns(new List<Claim>
            {
                new Claim("Permission", "Permissions.Users.View")
            });

            // Act - first call should hit the database
            await _handler.HandleAsync(authContext1);
            authContext1.HasSucceeded.Should().BeTrue();

            // Act - second call with same user, different requirement that also matches cached permissions
            var authContext2 = CreateAuthContext(user, "Permissions.Users.View");
            await _handler.HandleAsync(authContext2);
            authContext2.HasSucceeded.Should().BeTrue();

            // Assert - GetRolesAsync should only have been called once (cached)
            await _userManagerMock.Received(1).GetRolesAsync(appUser);
            await _roleManagerMock.Received(1).FindByNameAsync("Admin");
        }

        [Fact]
        public async Task HandleRequirementAsync_AdminRolePermissions_ResolvedThroughRoles()
        {
            // Arrange
            var userId = Guid.NewGuid().ToString();
            var user = CreateAuthenticatedUser(userId);
            var authContext = CreateAuthContext(user, "Permissions.Audits.View");

            var appUser = new ApplicationUser { Id = Guid.Parse(userId), IsActive = true };
            _userManagerMock.FindByIdAsync(userId).Returns(appUser);
            _userManagerMock.GetRolesAsync(appUser).Returns(new List<string> { "Admin", "Moderator" });

            var adminRole = new ApplicationRole { Name = "Admin" };
            _roleManagerMock.FindByNameAsync("Admin").Returns(adminRole);
            _roleManagerMock.GetClaimsAsync(adminRole).Returns(new List<Claim>
            {
                new Claim("Permission", "Permissions.Users.View"),
                new Claim("Permission", "Permissions.Audits.View")
            });

            var moderatorRole = new ApplicationRole { Name = "Moderator" };
            _roleManagerMock.FindByNameAsync("Moderator").Returns(moderatorRole);
            _roleManagerMock.GetClaimsAsync(moderatorRole).Returns(new List<Claim>
            {
                new Claim("Permission", "Permissions.Users.View")
            });

            // Act
            await _handler.HandleAsync(authContext);

            // Assert
            authContext.HasSucceeded.Should().BeTrue();
        }
    }
}