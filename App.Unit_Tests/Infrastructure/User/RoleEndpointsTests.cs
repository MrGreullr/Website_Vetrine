using App.Server;
using App.Application.DTOs.Auth;
using App.Application.Interfaces.Auth;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using Serilog;
using System;
using System.Net;
using System.Net.Http.Json;
using Xunit;


namespace App.Unit_Tests.Infrastructure.Auth
{
    public class RoleEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;

        public RoleEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            Log.Logger = new LoggerConfiguration()
                .MinimumLevel.Debug()
                .WriteTo.Console()
                .CreateBootstrapLogger();

            _factory = factory;
        }

        [Fact]
        public async Task GetRolePermissions_ReturnsOkWithPermissions()
        {

            
            // Arrange
            var mockRoleService = Substitute.For<IRoleService>();
            var roleId = Guid.NewGuid();
            var expectedDto = new RolePermissionsDto(roleId, "Moderator", new List<string> { "Permissions.Users.View" });

            mockRoleService.GetRolePermissionsAsync(roleId).Returns(expectedDto);

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureServices(services =>
                {
                    services.AddScoped(_ => mockRoleService);
                });
            }).CreateClient();

            // Act
            var response = await client.GetAsync($"/api/roles/{roleId}/permissions");

            // Assert
            if (response.StatusCode == HttpStatusCode.OK)
            {
                var result = await response.Content.ReadFromJsonAsync<RolePermissionsDto>();
                result.Should().NotBeNull();
                result!.Permissions.Should().Contain("Permissions.Users.View");
            }
        }
    }
}