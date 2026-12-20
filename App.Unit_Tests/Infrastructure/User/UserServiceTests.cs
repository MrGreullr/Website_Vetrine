using App.Application.DTOs.Auth;
using App.Application.Exceptions;
using App.Application.Interfaces.Caching; // Added using directive
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Moq;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;

namespace App.Tests.Services
{
    public class UserServiceTests
    {
        private readonly Mock<UserManager<ApplicationUser>> _mockUserManager;
        private readonly ApplicationDbContext _dbContext;
        private readonly Mock<ICacheInvalidator> _mockCacheInvalidator; // Added Mock
        private readonly UserService _userService;

        public UserServiceTests()
        {
            _mockUserManager = MockUserManager<ApplicationUser>();
            _mockCacheInvalidator = new Mock<ICacheInvalidator>(); // Instantiated Mock

            var mockConfig = new Mock<IConfiguration>();

            // THE FIX: Provide a dummy encryption key so ApplicationDbContext can instantiate successfully
            mockConfig.Setup(x => x["SecuritySettings:EncryptionKey"]).Returns("DummyTestKey_1234567890!");

            var dbOptions = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .ConfigureWarnings(x => x.Ignore(InMemoryEventId.TransactionIgnoredWarning))
                .Options;
            _dbContext = new ApplicationDbContext(dbOptions, mockConfig.Object);

            // Added mock to constructor
            _userService = new UserService(_mockUserManager.Object, _dbContext, _mockCacheInvalidator.Object);
        }

        private static Mock<UserManager<TUser>> MockUserManager<TUser>() where TUser : class
        {
            var store = new Mock<IUserStore<TUser>>();
            var mgr = new Mock<UserManager<TUser>>(store.Object, null, null, null, null, null, null, null, null);
            mgr.Object.UserValidators.Add(new UserValidator<TUser>());
            mgr.Object.PasswordValidators.Add(new PasswordValidator<TUser>());
            return mgr;
        }

        [Fact]
        public async Task GetUserByIdAsync_ShouldReturnUserDto_WhenUserExists()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var appUser = new ApplicationUser { Id = userId, Email = "test@test.com", FirstName = "John", LastName = "Doe" };

            _mockUserManager.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync(appUser);
            _mockUserManager.Setup(x => x.GetRolesAsync(appUser)).ReturnsAsync(new List<string> { "User" });

            // Act
            var result = await _userService.GetUserByIdAsync(userId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(userId, result.Id);
            Assert.Equal("test@test.com", result.Email);
        }

        [Fact]
        public async Task CreateUserAsync_ShouldThrowException_WhenEmailExists()
        {
            // Arrange
            var dto = new CreateUserDto("exist@test.com", "John", "Doe", "Pass123!", null);
            _mockUserManager.Setup(x => x.FindByEmailAsync(dto.Email)).ReturnsAsync(new ApplicationUser());

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ConflictException>(() => _userService.CreateUserAsync(dto));
            Assert.Contains("already exists", ex.Message);
        }

        [Fact]
        public async Task CreateUserAsync_ShouldReturnCreatedUser_WhenDataIsValid()
        {
            // Arrange
            var dto = new CreateUserDto("new@test.com", "Jane", "Smith", "Pass123!", new List<string> { "Admin" });

            _mockUserManager.Setup(x => x.FindByEmailAsync(dto.Email)).ReturnsAsync((ApplicationUser)null);
            _mockUserManager.Setup(x => x.CreateAsync(It.IsAny<ApplicationUser>(), dto.Password)).ReturnsAsync(IdentityResult.Success);
            _mockUserManager.Setup(x => x.AddToRolesAsync(It.IsAny<ApplicationUser>(), dto.Roles)).ReturnsAsync(IdentityResult.Success);
            _mockUserManager.Setup(x => x.GetRolesAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(dto.Roles);

            // Act
            var result = await _userService.CreateUserAsync(dto);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(dto.Email, result.Email);
            Assert.Equal(dto.FirstName, result.FirstName);
            Assert.Contains("Admin", result.Roles);
        }

        [Fact]
        public async Task DeleteUserAsync_ShouldThrowException_WhenTryingToDeleteLastAdmin()
        {
            // Arrange
            var adminId = Guid.NewGuid();
            var adminUser = new ApplicationUser { Id = adminId, Email = "admin@test.com" };

            _mockUserManager.Setup(x => x.FindByIdAsync(adminId.ToString())).ReturnsAsync(adminUser);
            _mockUserManager.Setup(x => x.GetRolesAsync(adminUser)).ReturnsAsync(new List<string> { "Admin" });
            _mockUserManager.Setup(x => x.GetUsersInRoleAsync("Admin")).ReturnsAsync(new List<ApplicationUser> { adminUser });

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ValidationException>(() => _userService.DeleteUserAsync(adminId));
            Assert.Contains("Cannot delete the last remaining Admin", ex.Message);
        }

        [Fact]
        public async Task UpdateUserAsync_ShouldUpdateProfile_WhenEmailIsNotChanged()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var appUser = new ApplicationUser { Id = userId, Email = "old@test.com", FirstName = "OldName" };
            var dto = new UpdateUserProfileDto("NewName", "NewLastName", "old@test.com");

            _mockUserManager.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync(appUser);
            _mockUserManager.Setup(x => x.UpdateAsync(appUser)).ReturnsAsync(IdentityResult.Success);

            // Act
            await _userService.UpdateUserAsync(userId, dto);

            // Assert
            _mockUserManager.Verify(x => x.UpdateAsync(It.Is<ApplicationUser>(u => u.FirstName == "NewName" && u.Email == "old@test.com")), Times.Once);
        }

        [Fact]
        public async Task UpdateUserAsync_ShouldThrowException_WhenEmailIsChanged()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var appUser = new ApplicationUser { Id = userId, Email = "old@test.com", FirstName = "OldName" };
            var dto = new UpdateUserProfileDto("NewName", "NewLastName", "hacker@test.com");

            _mockUserManager.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync(appUser);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ValidationException>(() => _userService.UpdateUserAsync(userId, dto));
            Assert.Contains("Email address cannot be changed via standard profile updates", ex.Message);
            _mockUserManager.Verify(x => x.UpdateAsync(It.IsAny<ApplicationUser>()), Times.Never);
        }

        // --- NEW TESTS FOR TIMEOUT LOGIC ---

        [Fact]
        public async Task SetUserTimeoutAsync_ShouldUpdateLockoutAndSecurityStamp_WhenUserExists()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var appUser = new ApplicationUser { Id = userId };
            var dto = new SetUserTimeoutDto(DateTimeOffset.UtcNow.AddDays(1));

            _mockUserManager.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync(appUser);

            // Act
            await _userService.SetUserTimeoutAsync(userId, dto);

            // Assert
            _mockUserManager.Verify(x => x.SetLockoutEndDateAsync(appUser, dto.LockoutEnd), Times.Once);
            _mockUserManager.Verify(x => x.UpdateSecurityStampAsync(appUser), Times.Once);

            // Verify Invalidations happened
            _mockCacheInvalidator.Verify(x => x.InvalidateUserAuth(userId.ToString()), Times.Once);
        }

        [Fact]
        public async Task SetUserTimeoutAsync_ShouldThrowException_WhenUserNotFound()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var dto = new SetUserTimeoutDto(null);

            _mockUserManager.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync((ApplicationUser)null);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<NotFoundException>(() => _userService.SetUserTimeoutAsync(userId, dto));
            Assert.Contains("User not found", ex.Message);
        }
    }
}