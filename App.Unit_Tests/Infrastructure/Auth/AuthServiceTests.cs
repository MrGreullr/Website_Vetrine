using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Email;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using NSubstitute;
using System.Security.Claims;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Auth
{
    public class AuthServiceTests
    {
        private readonly UserManager<ApplicationUser> _userManagerMock;
        private readonly RoleManager<ApplicationRole> _roleManagerMock;
        private readonly IConfiguration _configMock;
        private readonly IEmailService _emailServiceMock;
        private readonly IHttpContextAccessor _httpContextAccessorMock;
        private readonly ApplicationDbContext _dbContext;
        private readonly AuthService _authService;

        public AuthServiceTests()
        {
            var userStore = Substitute.For<IUserStore<ApplicationUser>>();
            _userManagerMock = Substitute.For<UserManager<ApplicationUser>>(userStore, null, null, null, null, null, null, null, null);

            var roleStore = Substitute.For<IRoleStore<ApplicationRole>>();
            _roleManagerMock = Substitute.For<RoleManager<ApplicationRole>>(roleStore, null, null, null, null);

            _configMock = Substitute.For<IConfiguration>();
            var jwtSection = Substitute.For<IConfigurationSection>();
            jwtSection["Secret"].Returns("x8h3dJ9KQ7L2mV0pYtWfN6sE4qR1zXaBcDeFgHiJkLm=");
            jwtSection["ExpirationInHours"].Returns("24");
            jwtSection["Issuer"].Returns("AppPlatform");
            jwtSection["Audience"].Returns("AppPlatformClient");

            _configMock.GetSection("Jwt").Returns(jwtSection);
            _configMock["Jwt:Secret"].Returns("x8h3dJ9KQ7L2mV0pYtWfN6sE4qR1zXaBcDeFgHiJkLm=");
            _configMock["Jwt:ValidIssuer"].Returns("AppPlatform");
            _configMock["Jwt:ValidAudience"].Returns("AppPlatformClient");

            _emailServiceMock = Substitute.For<IEmailService>();
            _httpContextAccessorMock = Substitute.For<IHttpContextAccessor>();

            var dbOptions = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            _dbContext = new ApplicationDbContext(dbOptions, _configMock);

            _authService = new AuthService(_userManagerMock, _roleManagerMock, _configMock, _emailServiceMock, _httpContextAccessorMock, _dbContext);
        }

        [Fact]
        public async Task LoginAsync_WithValidCredentials_ShouldReturnTokenAndPermissions()
        {
            // Arrange
            var loginRequest = new LoginRequestDto
            {
                Email = "test@user.com",
                Password = "Password123!"
            };
            var mockUser = new ApplicationUser { Id = Guid.NewGuid(), Email = "test@user.com", FirstName = "John", IsActive = true };

            _userManagerMock.FindByEmailAsync(loginRequest.Email).Returns(mockUser);
            _userManagerMock.CheckPasswordAsync(mockUser, loginRequest.Password).Returns(true);
            _userManagerMock.UpdateAsync(mockUser).Returns(IdentityResult.Success);

            var roleName = "Admin";
            _userManagerMock.GetRolesAsync(mockUser).Returns(new List<string> { roleName });

            var mockRole = new ApplicationRole { Name = roleName };
            _roleManagerMock.FindByNameAsync(roleName).Returns(mockRole);

            _roleManagerMock.GetClaimsAsync(mockRole).Returns(new List<Claim>
            {
                new Claim("Permission", "Permissions.Users.View")
            });

            // Act
            var result = await _authService.LoginAsync(loginRequest);

            // Assert
            result.Should().NotBeNull();
            result.IsSuccess.Should().BeTrue();
            result.FirstName.Should().Be("John");
            result.Permissions.Should().Contain("Permissions.Users.View");

            await _userManagerMock.Received(1).UpdateAsync(Arg.Is<ApplicationUser>(u => u.LastLogin != null));
        }

        [Fact]
        public async Task LoginAsync_WithInactiveAccount_ShouldThrowUnauthorized()
        {
            // Arrange
            var loginRequest = new LoginRequestDto
            {
                Email = "test@user.com",
                Password = "Password123"
            };
            var mockUser = new ApplicationUser { Id = Guid.NewGuid(), Email = "banned@user.com", IsActive = false };

            _userManagerMock.FindByEmailAsync(loginRequest.Email).Returns(mockUser);
            _userManagerMock.CheckPasswordAsync(mockUser, loginRequest.Password).Returns(true);

            // Act
            Func<Task> action = async () => await _authService.LoginAsync(loginRequest);

            // Assert
            // FIX: Expect UnauthorizedException instead of UnauthorizedAccessException
            await action.Should().ThrowAsync<UnauthorizedException>().WithMessage("Account is disabled.");
        }
    }
}