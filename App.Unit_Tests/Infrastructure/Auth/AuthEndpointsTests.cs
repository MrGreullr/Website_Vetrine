using App.Server;
using App.Server.Middlewares; // Ensure this is imported
using App.Application.DTOs.Auth;
using App.Application.Interfaces.Auth;
using Microsoft.Extensions.DependencyInjection.Extensions;
using FluentAssertions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Auth
{
    public class AuthEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;

        public AuthEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            // Removed Environment.SetEnvironmentVariable calls since CustomWebApplicationFactory handles it
        }

        [Fact]
        public async Task Login_WithInvalidCredentials_ReturnsBadRequestOrUnauthorized()
        {
            // Arrange
            var mockAuthService = Substitute.For<IAuthService>();
            mockAuthService.LoginAsync(Arg.Any<LoginRequestDto>())
                .Returns(Task.FromException<AuthResponseDto>(new UnauthorizedAccessException("Invalid email or password.")));

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    // Remove the real service and inject the mock
                    services.RemoveAll<IAuthService>();
                    services.AddScoped(_ => mockAuthService);

                    // WE REMOVED THE IN-MEMORY DB OVERRIDES HERE!
                    // CustomWebApplicationFactory already provides a fresh LocalDB for this test.
                });
            }).CreateClient();

            // Act
            var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto { Email = "bad@user.com", Password = "wrongpassword" });
            var body = await response.Content.ReadAsStringAsync();

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.Unauthorized, $"Response body: {body}");
        }
    }
}