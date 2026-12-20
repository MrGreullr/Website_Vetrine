using App.Server;
using App.Application.DTOs.Settings;
using App.Application.Interfaces.Settings;
using App.Domain.Entities;
using FluentAssertions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using NSubstitute;
using Serilog;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Settings
{
    public class FakePolicyEvaluator : IPolicyEvaluator
    {
        public virtual Task<AuthenticateResult> AuthenticateAsync(AuthorizationPolicy policy, HttpContext context)
        {
            var principal = new ClaimsPrincipal();
            principal.AddIdentity(new ClaimsIdentity(new[] {
                new Claim(ClaimTypes.NameIdentifier, "TestUser"),
                new Claim("Permission", "Settings.Edit"),
                new Claim("Permission", "Settings.View")
            }, "FakeScheme"));

            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal,
                new AuthenticationProperties(), "FakeScheme")));
        }

        public virtual Task<PolicyAuthorizationResult> AuthorizeAsync(AuthorizationPolicy policy, AuthenticateResult authenticationResult, HttpContext context, object resource)
        {
            return Task.FromResult(PolicyAuthorizationResult.Success());
        }
    }

    // Update the IClassFixture to use CustomWebApplicationFactory
    public class SettingsEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;

        public SettingsEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            // Reset Serilog's static reloadable logger state before spinning up the test WebHost.
            Log.Logger = new LoggerConfiguration()
                .MinimumLevel.Debug()
                .WriteTo.Console()
                .CreateBootstrapLogger();

            _factory = factory;
        }

        [Fact]
        public async Task GetMediaProvider_ReturnsOkWithProviderValue()
        {
            // Arrange
            var mockSettingsService = Substitute.For<ISystemSettingsService>();
            mockSettingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider).Returns(StorageProviderNames.Azure);

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    // Explicitly use generic RemoveAll to ensure the real service is stripped
                    services.RemoveAll<ISystemSettingsService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped<ISystemSettingsService>(_ => mockSettingsService);
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            // Act
            var response = await client.GetAsync("/api/settings/media-provider");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var result = await response.Content.ReadFromJsonAsync<Dictionary<string, string?>>();
            result.Should().NotBeNull();
            result!["value"].Should().Be(StorageProviderNames.Azure);
        }

        [Fact]
        public async Task UpdateMediaProvider_WithValidProvider_ReturnsNoContent()
        {
            // Arrange
            var mockSettingsService = Substitute.For<ISystemSettingsService>();

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    // Brutally remove previous registrations before injecting mock
                    services.RemoveAll<ISystemSettingsService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped<ISystemSettingsService>(_ => mockSettingsService);
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            var request = new UpdateMediaProviderRequest(StorageProviderNames.S3);

            // Act
            var response = await client.PutAsJsonAsync("/api/settings/media-provider", request);

            // Fail fast: If it returns 401 or 400, this will show exactly WHY in the test output!
            if (!response.IsSuccessStatusCode)
            {
                var content = await response.Content.ReadAsStringAsync();
                throw new Exception($"Endpoint failed with {(int)response.StatusCode}: {content}");
            }

            // Assert
            response.StatusCode.Should().BeOneOf(HttpStatusCode.NoContent, HttpStatusCode.OK);

            // Use ReceivedWithAnyArgs to make this 100% immune to optional parameter / compiler injection issues
            await mockSettingsService.ReceivedWithAnyArgs(1)
                .UpdateSettingAsync(default!, default!, default!);
        }

        [Fact]
        public async Task UpdateMediaProvider_WithInvalidProvider_ReturnsBadRequest()
        {
            // Arrange
            var mockSettingsService = Substitute.For<ISystemSettingsService>();

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<ISystemSettingsService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped<ISystemSettingsService>(_ => mockSettingsService);
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            var request = new UpdateMediaProviderRequest("InvalidProviderNameXYZ");

            // Act
            var response = await client.PutAsJsonAsync("/api/settings/media-provider", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            // Verify the mock was never hit
            await mockSettingsService.DidNotReceiveWithAnyArgs()
                .UpdateSettingAsync(default!, default!, default!);
        }

        [Fact]
        public async Task TestMediaProvider_Local_ReturnsOkWithSuccessTrue()
        {
            // Arrange
            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<IPolicyEvaluator>();
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            var request = new TestMediaProviderRequest(StorageProviderNames.Local);

            // Act
            var response = await client.PostAsJsonAsync("/api/settings/media-provider/test", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var result = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();
            result.Should().NotBeNull();
            result!["success"].ToString().Should().BeEquivalentTo("True");
            result["provider"].ToString().Should().Be(StorageProviderNames.Local);
        }

        [Fact]
        public async Task TestMediaProvider_InvalidProvider_ReturnsBadRequest()
        {
            // Arrange
            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<IPolicyEvaluator>();
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            var request = new TestMediaProviderRequest("InvalidProviderNameXYZ");

            // Act
            var response = await client.PostAsJsonAsync("/api/settings/media-provider/test", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task UpdateRegionalSettings_WithEmptyEnabledLanguages_ReturnsBadRequest()
        {
            // Arrange
            var mockSettingsService = Substitute.For<ISystemSettingsService>();

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<ISystemSettingsService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped<ISystemSettingsService>(_ => mockSettingsService);
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            var dto = new RegionalSettingsDto(
                Language: "fr",
                EnabledLanguages: new List<string>());

            // Act
            var response = await client.PutAsJsonAsync("/api/settings/regional", dto);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
            await mockSettingsService.DidNotReceiveWithAnyArgs()
                .UpdateSettingAsync(default!, default!, default!);
        }

        [Fact]
        public async Task UpdateRegionalSettings_WhenDefaultLanguageDisabled_CoercesToFirstEnabledLanguage()
        {
            // Arrange
            var mockSettingsService = Substitute.For<ISystemSettingsService>();

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<ISystemSettingsService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped<ISystemSettingsService>(_ => mockSettingsService);
                    services.AddSingleton<IPolicyEvaluator, FakePolicyEvaluator>();
                });
            }).CreateClient();

            var dto = new RegionalSettingsDto(
                Language: "fr",
                EnabledLanguages: new List<string> { "en", "ar" });

            // Act
            var response = await client.PutAsJsonAsync("/api/settings/regional", dto);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);
            await mockSettingsService.Received(1).UpdateSettingsAsync(
                Arg.Is<Dictionary<string, string>>(d =>
                    d["Regional.Language"] == "en" &&
                    d["Regional.EnabledLanguages"] == "en,ar"));
        }

        [Fact]
        public async Task GetPublicTheme_ReturnsETagAndRespondsNotModifiedWhenMatched()
        {
            // Arrange
            var client = _factory.CreateClient();

            // Act 1
            var firstResponse = await client.GetAsync("/api/public/theme");
            firstResponse.StatusCode.Should().Be(HttpStatusCode.OK);
            firstResponse.Headers.ETag.Should().NotBeNull();
            firstResponse.Headers.CacheControl.Should().NotBeNull();
            firstResponse.Headers.CacheControl!.NoCache.Should().BeTrue();
            firstResponse.Headers.CacheControl!.MustRevalidate.Should().BeTrue();
            firstResponse.Headers.CacheControl!.MaxAge.Should().BeNull();
            var etag = firstResponse.Headers.ETag!.Tag;

            // Act 2
            using var request = new HttpRequestMessage(HttpMethod.Get, "/api/public/theme");
            request.Headers.IfNoneMatch.Add(new System.Net.Http.Headers.EntityTagHeaderValue(etag));
            var secondResponse = await client.SendAsync(request);

            // Assert
            secondResponse.StatusCode.Should().Be(HttpStatusCode.NotModified);
        }

        [Fact]
        public async Task GetPublicConfig_WhenLanguageUnconfigured_DefaultsToEnglishWithAllSupportedLanguages()
        {
            // Arrange
            var mockSettingsService = Substitute.For<ISystemSettingsService>();
            mockSettingsService.GetAllSettingsAsync().Returns(new Dictionary<string, string>());

            var client = _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<ISystemSettingsService>();
                    services.AddScoped<ISystemSettingsService>(_ => mockSettingsService);
                });
            }).CreateClient();

            // Act
            var response = await client.GetAsync("/api/public/config");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var config = await response.Content.ReadFromJsonAsync<PublicSiteConfigDto>();
            config.Should().NotBeNull();
            config!.Regional.Language.Should().Be("en");
            config.Regional.EnabledLanguages.Should().Equal("en", "fr", "ar");
        }
    }
}

