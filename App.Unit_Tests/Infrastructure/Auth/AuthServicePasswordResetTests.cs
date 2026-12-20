using App.Application.DTOs.Auth;
using App.Application.Interfaces.Email;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using NSubstitute;
using System;
using System.Threading.Tasks;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Auth
{
    public class AuthServicePasswordResetTests
    {
        private readonly UserManager<ApplicationUser> _userManagerMock;
        private readonly RoleManager<ApplicationRole> _roleManagerMock;
        private readonly IConfiguration _configMock;
        private readonly IEmailService _emailServiceMock;
        private readonly IHttpContextAccessor _httpContextAccessorMock;
        private readonly ApplicationDbContext _dbContext;
        private readonly AuthService _authService;

        public AuthServicePasswordResetTests()
        {
            var store = Substitute.For<IUserStore<ApplicationUser>>();
            _userManagerMock = Substitute.For<UserManager<ApplicationUser>>(store, null, null, null, null, null, null, null, null);

            var roleStore = Substitute.For<IRoleStore<ApplicationRole>>();
            _roleManagerMock = Substitute.For<RoleManager<ApplicationRole>>(roleStore, null, null, null, null);

            _configMock = Substitute.For<IConfiguration>();
            _emailServiceMock = Substitute.For<IEmailService>();
            _httpContextAccessorMock = Substitute.For<IHttpContextAccessor>();

            // Setup an in-memory database for testing the DbContext dependency
            var dbOptions = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            _dbContext = new ApplicationDbContext(dbOptions, _configMock);

            _authService = new AuthService(_userManagerMock, _roleManagerMock, _configMock, _emailServiceMock, _httpContextAccessorMock, _dbContext);
        }

        [Fact]
        public async Task ForgotPasswordAsync_WhenEmailDoesNotExist_ShouldNotSendEmail_ToPreventEnumeration()
        {
            // Arrange
            var fakeEmail = "hacker@test.com";
            _userManagerMock.FindByEmailAsync(fakeEmail).Returns((ApplicationUser?)null);

            // Act
            await _authService.ForgotPasswordAsync(fakeEmail);

            // Assert
            await _userManagerMock.DidNotReceive().GeneratePasswordResetTokenAsync(Arg.Any<ApplicationUser>());
            await _emailServiceMock.DidNotReceive().SendEmailAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>());
        }

        [Fact]
        public async Task ForgotPasswordAsync_WhenSuccessful_ShouldUrlEncodeTokenAndEmailInPath()
        {
            // Arrange
            var user = new ApplicationUser { Email = "user@test.com", FirstName = "John" };
            var rawToken = "raw+token/with=specialChars";

            _userManagerMock.FindByEmailAsync(user.Email).Returns(user);
            _userManagerMock.GeneratePasswordResetTokenAsync(user).Returns(rawToken);
            _configMock["AppUrl"].Returns("https://example.com");

            // Act
            await _authService.ForgotPasswordAsync(user.Email);

            // Assert
            var expectedEncodedToken = Uri.EscapeDataString(rawToken);
            var expectedEncodedEmail = Uri.EscapeDataString(user.Email);
            var expectedUrl = $"https://example.com/reset-password/{expectedEncodedToken}?email={expectedEncodedEmail}";

            await _emailServiceMock.Received(1).SendEmailAsync(
                user.Email,
                "Reset Your Password - Platform",
                Arg.Is<string>(body => body.Contains(expectedUrl))
            );
        }

        [Fact]
        public async Task ResetPasswordAsync_WithInvalidToken_ShouldThrowException()
        {
            // Arrange
            var request = new ResetPasswordRequestDto("user@test.com", "bad-token", "NewPass123!");
            var user = new ApplicationUser { Email = "user@test.com" };

            _userManagerMock.FindByEmailAsync(request.Email).Returns(user);

            var failedResult = IdentityResult.Failed(new IdentityError { Description = "Invalid token." });
            _userManagerMock.ResetPasswordAsync(user, request.Token, request.NewPassword).Returns(failedResult);

            // Act
            Func<Task> action = async () => await _authService.ResetPasswordAsync(request);

            // Assert
            await action.Should().ThrowAsync<Exception>().WithMessage("Password reset failed: Invalid token.");
        }

        [Fact]
        public async Task ResetPasswordAsync_WithValidData_ShouldSucceed()
        {
            // Arrange
            var request = new ResetPasswordRequestDto("user@test.com", "good-token", "NewPass123!");
            var user = new ApplicationUser { Email = "user@test.com" };

            _userManagerMock.FindByEmailAsync(request.Email).Returns(user);
            _userManagerMock.ResetPasswordAsync(user, request.Token, request.NewPassword).Returns(IdentityResult.Success);

            // Act
            Func<Task> action = async () => await _authService.ResetPasswordAsync(request);

            // Assert
            await action.Should().NotThrowAsync();
            await _userManagerMock.Received(1).ResetPasswordAsync(user, request.Token, request.NewPassword);
        }
    }
}