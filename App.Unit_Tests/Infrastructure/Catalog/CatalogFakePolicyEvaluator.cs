using App.Server;
using App.Unit_Tests;
using App.Application.Common.Models;
using App.Application.DTOs.Catalog;
using App.Application.Interfaces.Catalog;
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
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Catalog
{
    public class CatalogFakePolicyEvaluator : IPolicyEvaluator
    {
        public virtual Task<AuthenticateResult> AuthenticateAsync(AuthorizationPolicy policy, HttpContext context)
        {
            var principal = new ClaimsPrincipal();
            principal.AddIdentity(new ClaimsIdentity(new[] {
                new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.Name, "TestAdmin"),
                new Claim("Permission", "Permissions.Catalog.View"),
                new Claim("Permission", "Permissions.Catalog.Create"),
                new Claim("Permission", "Permissions.Catalog.Edit"),
                new Claim("Permission", "Permissions.Catalog.Delete")
            }, "FakeScheme"));

            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal,
                new AuthenticationProperties(), "FakeScheme")));
        }

        public virtual Task<PolicyAuthorizationResult> AuthorizeAsync(AuthorizationPolicy policy, AuthenticateResult authenticationResult, HttpContext context, object resource)
        {
            return Task.FromResult(PolicyAuthorizationResult.Success());
        }
    }

    public class CatalogEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;

        public CatalogEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        private static WebApplicationFactory<Program> CreateFactoryWithMock(
            CustomWebApplicationFactory<Program> baseFactory,
            ICatalogItemService mockService)
        {
            return baseFactory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<ICatalogItemService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped(_ => mockService);
                    services.AddSingleton<IPolicyEvaluator, CatalogFakePolicyEvaluator>();
                });
            });
        }

        [Fact]
        public async Task GetPublicCatalog_ReturnsOkWithItems()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var expectedItems = new List<CatalogItemSummaryDto>
            {
                new CatalogItemSummaryDto(Guid.NewGuid(), "Ocean View", "DevCo", "Miami", "Q4 2025", "Active", "Desc", null, 5)
            };

            var itemsJson = JsonSerializer.Serialize(expectedItems);
            var wrapperJson = $"{{\"Items\":{itemsJson},\"TotalCount\":1,\"TotalPages\":1}}";
            var pagedResult = JsonSerializer.Deserialize<PagedResult<CatalogItemSummaryDto>>(wrapperJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;

            mockService.GetPublicCatalogAsync(Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CatalogSearchFilter?>(), Arg.Any<CancellationToken>())
                .Returns(pagedResult);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();

            // Act
            var response = await client.GetAsync("/api/catalog/projects");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var jsonStr = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<JsonNode>(jsonStr, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            result.Should().NotBeNull();
            var itemsArray = result!["items"]?.AsArray() ?? result!["Items"]?.AsArray();
            itemsArray.Should().NotBeNull();
            itemsArray!.Count.Should().Be(1);
            itemsArray[0]?["name"]?.ToString().Should().Be("Ocean View");
        }

        [Fact]
        public async Task GetPublicProjectDetails_ExistingId_ReturnsOkWithItem()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var projectId = Guid.NewGuid();
            var expectedProject = new CatalogItemDisplayDto(
                projectId, "Sky Tower", "DevCo", "NY", "Q4 2026", "Planning", "Desc", null, null,
                new List<string>(), new List<Guid>(), new List<string>(), new List<StatDto>(),
                new OverviewDto("", new List<string>(), "", "", new List<OverviewImageDto>()),
                new SpecificationsDto(new List<SpecificationDto>(), new List<SpecificationDto>()),
                new List<VariantDto>()
            );

            mockService.GetProjectDetailsAsync(projectId, Arg.Any<CancellationToken>()).Returns(expectedProject);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();

            // Act
            var response = await client.GetAsync($"/api/catalog/projects/{projectId}");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var result = await response.Content.ReadFromJsonAsync<CatalogItemDisplayDto>();
            result.Should().NotBeNull();
            result!.Id.Should().Be(projectId);
        }

        [Fact]
        public async Task GetPublicProjectDetails_NonExistentId_ReturnsNotFound()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            mockService.GetProjectDetailsAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>()).Returns((CatalogItemDisplayDto?)null);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();

            // Act
            var response = await client.GetAsync($"/api/catalog/projects/{Guid.NewGuid()}");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task CreateProject_ValidRequest_ReturnsCreated()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var createdId = Guid.NewGuid();
            var expectedDto = new CatalogItemDisplayDto(
                createdId, "New Project", "Dev", "Loc", "2026", "Active", "Desc", null, null,
                new List<string>(), new List<Guid>(), new List<string>(), new List<StatDto>(),
                new OverviewDto("", new List<string>(), "", "", new List<OverviewImageDto>()),
                new SpecificationsDto(new List<SpecificationDto>(), new List<SpecificationDto>()),
                new List<VariantDto>()
            );

            mockService.CreateProjectAsync(Arg.Any<CreateCatalogItemDto>(), Arg.Any<CancellationToken>())
                .Returns(expectedDto);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();

            var request = new CreateCatalogItemDto("New Project", "Dev", "Loc", "2026", "Active", "Desc", true, null, null, null, null, null);

            // Act
            var response = await client.PostAsJsonAsync("/api/realestate", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.Created);
            response.Headers.Location.Should().NotBeNull();
            response.Headers.Location!.ToString().Should().Contain(createdId.ToString());
        }

        [Fact]
        public async Task UpdateProject_ValidRequest_ReturnsOk()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var projectId = Guid.NewGuid();
            var updatedDto = new CatalogItemDisplayDto(
                projectId, "Updated Project", "Dev", "Loc", "2026", "Active", "Desc", null, null,
                new List<string>(), new List<Guid>(), new List<string>(), new List<StatDto>(),
                new OverviewDto("", new List<string>(), "", "", new List<OverviewImageDto>()),
                new SpecificationsDto(new List<SpecificationDto>(), new List<SpecificationDto>()),
                new List<VariantDto>()
            );

            mockService.UpdateProjectAsync(Arg.Any<UpdateCatalogItemDto>(), Arg.Any<CancellationToken>())
                .Returns(updatedDto);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();
            var request = new UpdateCatalogItemDto(projectId, "Updated Project", "Dev", "Loc", "2026", "Active", "Desc", true, null, null, null, null, null);

            // Act
            var response = await client.PutAsJsonAsync($"/api/realestate/{projectId}", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var result = await response.Content.ReadFromJsonAsync<CatalogItemDisplayDto>();
            result.Should().NotBeNull();
            result!.Name.Should().Be("Updated Project");
        }

        [Fact]
        public async Task UpdateProject_IdMismatch_ReturnsBadRequest()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();
            var request = new UpdateCatalogItemDto(Guid.NewGuid(), "Mismatch", "Dev", "Loc", "2026", "Active", "Desc", true, null, null, null, null, null);

            // Act
            var response = await client.PutAsJsonAsync($"/api/realestate/{Guid.NewGuid()}", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task DeleteProject_ExistingId_ReturnsNoContent()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var projectId = Guid.NewGuid();
            mockService.DeleteProjectAsync(projectId, Arg.Any<CancellationToken>()).Returns(true);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();

            // Act
            var response = await client.DeleteAsync($"/api/realestate/{projectId}");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        }

        [Fact]
        public async Task CreateProjectUnit_ValidRequest_ReturnsOk()
        {
            // Arrange
            var mockService = Substitute.For<ICatalogItemService>();
            var unitId = Guid.NewGuid();
            var projectId = Guid.NewGuid();
            var createdUnit = new VariantDto(unitId, projectId, "1", "T2", "Unit 101", "50.5", "10", 15000000m, 2, 1, "Available", new List<string>(), false, null, null, null, null);

            mockService.AddUnitAsync(Arg.Any<CreateVariantDto>(), Arg.Any<CancellationToken>())
                .Returns(createdUnit);

            var client = CreateFactoryWithMock(_factory, mockService).CreateClient();

            var request = new CreateVariantDto(projectId, "1", "T2", "Unit 101", "50.5", "10", 15000000m, 2, 1, "Available", new List<string>(), false, null, null);

            // Act
            var response = await client.PostAsJsonAsync("/api/realestate/units", request);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
        }
    }
}
