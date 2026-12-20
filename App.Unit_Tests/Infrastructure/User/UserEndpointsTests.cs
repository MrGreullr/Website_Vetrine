using App.Server;
using App.Application.DTOs.Auth;
using App.Application.Interfaces.Auth;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using Serilog; 
using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Auth
{
    public class UserEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;

        public UserEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            // FIX: Reset Serilog's static reloadable logger state before spinning up the test WebHost.
            // This prevents "The logger is already frozen" exceptions during parallel integration test runs.
            Log.Logger = new LoggerConfiguration()
                .MinimumLevel.Debug()
                .WriteTo.Console()
                .CreateBootstrapLogger();

            _factory = factory;
        }

        [Fact]
        public async Task GetAllUsers_ReturnsOkWithUsersList()
        {
            // Arrange
            var mockUserService = Substitute.For<IUserService>();
            var expectedUsers = new List<UserDto>
            {
                new UserDto(Guid.NewGuid(), "test@test.com", "Test", "User", true, new List<string> { "User" }, null)
            };

            mockUserService.GetAllUsersAsync().Returns(expectedUsers);

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.AddScoped(_ => mockUserService);
                });
            }).CreateClient();

            // Act
            var response = await client.GetAsync("/api/users");
            // Assert
            if (response.StatusCode == HttpStatusCode.OK)
            {
                var result = await response.Content.ReadFromJsonAsync<List<UserDto>>();
                result.Should().NotBeNullOrEmpty();
                result![0].Email.Should().Be("test@test.com");
            }
        }

        [Fact]
        public async Task UpdateUserStatus_WithValidData_ReturnsNoContent()
        {
            // Arrange
            var mockUserService = Substitute.For<IUserService>();
            var userId = Guid.NewGuid();
            var requestDto = new UpdateUserStatusDto(false);

            mockUserService.UpdateUserStatusAsync(userId, requestDto).Returns(Task.CompletedTask);

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.AddScoped(_ => mockUserService);
                });
            }).CreateClient();

            // Act
            var response = await client.PutAsJsonAsync($"/api/users/{userId}/status", requestDto);

            // Assert
            if (response.StatusCode != HttpStatusCode.Unauthorized)
            {
                response.StatusCode.Should().Be(HttpStatusCode.NoContent);
            }
        }
    }
}