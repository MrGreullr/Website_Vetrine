using App.Application.DTOs.Auth;
using App.Application.Interfaces.Caching;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Memory;
using NSubstitute;
using System;
using App.Application.Exceptions;
using System.Security.Claims;
using System.Threading.Tasks;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Auth
{
    public class RoleServiceTests
    {
        private readonly RoleManager<ApplicationRole> _roleManagerMock;
        private readonly IMemoryCache _memoryCache;
        private readonly ICacheInvalidator _cacheInvalidatorMock;
        private readonly RoleService _roleService;

        public RoleServiceTests()
        {
            var roleStore = Substitute.For<IRoleStore<ApplicationRole>>();
            _roleManagerMock = Substitute.For<RoleManager<ApplicationRole>>(roleStore, null, null, null, null);
            _memoryCache = new MemoryCache(new MemoryCacheOptions());
            _cacheInvalidatorMock = new CacheInvalidator(_memoryCache);

            _roleService = new RoleService(_roleManagerMock, _memoryCache, _cacheInvalidatorMock);
        }

        [Fact]
        public async Task CreateRoleAsync_WithValidData_ReturnsRoleDto()
        {
            var dto = new CreateRoleDto("Manager");
            _roleManagerMock.RoleExistsAsync("Manager").Returns(false);
            _roleManagerMock.CreateAsync(Arg.Any<ApplicationRole>()).Returns(IdentityResult.Success);

            var result = await _roleService.CreateRoleAsync(dto);

            result.Should().NotBeNull();
            result.Name.Should().Be("Manager");
            result.IsSystemRole.Should().BeFalse();
        }

        [Fact]
        public async Task UpdateRolePermissionsAsync_WithValidPermissions_UpdatesClaimsAndClearsCache()
        {
            var roleId = Guid.NewGuid();
            var role = new ApplicationRole { Id = roleId, Name = "Moderator" };
            var request = new UpdateRolePermissionsDto(new List<string> { "Permissions.Users.View" });

            _roleManagerMock.FindByIdAsync(roleId.ToString()).Returns(role);

            var existingClaim = new Claim("Permission", "Permissions.Old.Claim");
            _roleManagerMock.GetClaimsAsync(role).Returns(new List<Claim> { existingClaim });
            _roleManagerMock.RemoveClaimAsync(role, Arg.Any<Claim>()).Returns(IdentityResult.Success);
            _roleManagerMock.AddClaimAsync(role, Arg.Any<Claim>()).Returns(IdentityResult.Success);

            await _roleService.UpdateRolePermissionsAsync(roleId, request);

            await _roleManagerMock.Received(1).RemoveClaimAsync(role, Arg.Is<Claim>(c => c.Value == "Permissions.Old.Claim"));
            await _roleManagerMock.Received(1).AddClaimAsync(role, Arg.Is<Claim>(c => c.Value == "Permissions.Users.View"));
        }

        [Fact]
        public async Task UpdateRolePermissionsAsync_WithModifierButMissingView_ThrowsValidationException()
        {
            var roleId = Guid.NewGuid();
            var role = new ApplicationRole { Id = roleId, Name = "Moderator" };
            var request = new UpdateRolePermissionsDto(new List<string> { "Permissions.Users.Create" });

            _roleManagerMock.FindByIdAsync(roleId.ToString()).Returns(role);

            Func<Task> action = async () => await _roleService.UpdateRolePermissionsAsync(roleId, request);

            await action.Should().ThrowAsync<ValidationException>()
                .WithMessage("*Cannot assign modifier permissions*without the*View*permission*");
        }

        [Fact]
        public async Task UpdateRolePermissionsAsync_WithInvalidPermissionString_ThrowsValidationException()
        {
            var roleId = Guid.NewGuid();
            var role = new ApplicationRole { Id = roleId, Name = "Moderator" };
            var request = new UpdateRolePermissionsDto(new List<string> { "Fake.Hacked.Permission" });

            _roleManagerMock.FindByIdAsync(roleId.ToString()).Returns(role);

            Func<Task> action = async () => await _roleService.UpdateRolePermissionsAsync(roleId, request);

            await action.Should().ThrowAsync<ValidationException>()
                .WithMessage("*is not registered on the platform*");
        }
    }
}
