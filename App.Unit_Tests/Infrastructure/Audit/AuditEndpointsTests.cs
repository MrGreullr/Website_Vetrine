using App.Unit_Tests;
using FluentAssertions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using App.Application.Common.Models;
using App.Application.DTOs.Auditing;
using App.Application.Interfaces.Auditing;
using App.Application.Security;
using App.Server;
using NSubstitute;
using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Xunit;

namespace App.Unit_Tests.Server.Endpoints
{
    public class AuditFakePolicyEvaluator : IPolicyEvaluator
    {
        public virtual Task<AuthenticateResult> AuthenticateAsync(AuthorizationPolicy policy, HttpContext context)
        {
            var principal = new ClaimsPrincipal();
            principal.AddIdentity(new ClaimsIdentity(new[] {
                new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.Name, "TestUser"),
                new Claim(ClaimTypes.Role, "Admin"),
                new Claim("Permission", Permissions.Audits.View),
                new Claim("Permission", Permissions.Audits.Delete)
            }, "FakeScheme"));

            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal,
                new AuthenticationProperties(), "FakeScheme")));
        }

        public virtual Task<PolicyAuthorizationResult> AuthorizeAsync(AuthorizationPolicy policy, AuthenticateResult authenticationResult, HttpContext context, object resource)
        {
            return Task.FromResult(PolicyAuthorizationResult.Success());
        }
    }

    public class AuditEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;
        private static readonly JsonSerializerOptions _jsonOptions = new() { PropertyNameCaseInsensitive = true };

        public AuditEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        private HttpClient CreateClientWithMock(IAuditService auditServiceMock)
        {
            return _factory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<IAuditService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    services.AddScoped(_ => auditServiceMock);
                    services.AddSingleton<IPolicyEvaluator, AuditFakePolicyEvaluator>();
                });
            }).CreateClient();
        }

        [Fact]
        public async Task GetAuditableTables_Returns200Ok_WithTablesDictionary()
        {
            // Arrange
            var auditService = Substitute.For<IAuditService>();
            var expectedTables = new Dictionary<string, string>
            {
                { "CatalogItem", "Catalog Items" },
                { "ApplicationUser", "System Users" }
            };

            auditService.GetAuditableTablesAsync(Arg.Any<CancellationToken>())
                .Returns(expectedTables);

            var client = CreateClientWithMock(auditService);

            // Act
            var response = await client.GetAsync("/api/audits/tables");
            var content = await response.Content.ReadAsStringAsync();

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK, $"API returned {response.StatusCode} with body: {content}");

            var result = JsonSerializer.Deserialize<Dictionary<string, string>>(content, _jsonOptions);
            result.Should().NotBeNull();
            result.Should().BeEquivalentTo(expectedTables);
        }

        [Fact]
        public async Task SearchSystemAudits_Returns200Ok_WithPagedResult()
        {
            // Arrange
            var auditService = Substitute.For<IAuditService>();
            var filter = new AuditFilterDto { PageNumber = 1, PageSize = 10, TableName = "CatalogItem" };
            var expectedAudits = new PagedResult<AuditTrailDto>
            {
                Items = new List<AuditTrailDto>
                {
                    new AuditTrailDto { Id = Guid.NewGuid(), TableName = "CatalogItem", Action = "Create" }
                },
                TotalCount = 1,
                Page = 1,
                PageSize = 10
            };

            auditService.GetSystemAuditsAsync(Arg.Any<AuditFilterDto>(), Arg.Any<CancellationToken>())
                .Returns(expectedAudits);

            var client = CreateClientWithMock(auditService);

            // Act
            var response = await client.PostAsJsonAsync("/api/audits/search", filter);
            var content = await response.Content.ReadAsStringAsync();

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK, $"API returned {response.StatusCode} with body: {content}");

            var result = JsonSerializer.Deserialize<PagedResult<AuditTrailDto>>(content, _jsonOptions);
            result.Should().NotBeNull();
            result!.TotalCount.Should().Be(1);
            result.Items.Should().HaveCount(1);
        }

        [Fact]
        public async Task GetEntityHistory_Returns200Ok_WithHistoryList()
        {
            // Arrange
            var auditService = Substitute.For<IAuditService>();
            var tableName = "CatalogItem";
            var primaryKey = "123-abc";
            var expectedHistory = new List<AuditTrailDto>
            {
                new AuditTrailDto { Id = Guid.NewGuid(), TableName = tableName, PrimaryKey = primaryKey, Action = "Update" }
            };

            auditService.GetEntityHistoryAsync(tableName, primaryKey, Arg.Any<CancellationToken>())
                .Returns(expectedHistory);

            var client = CreateClientWithMock(auditService);

            // Act
            var response = await client.GetAsync($"/api/audits/history/{tableName}/{primaryKey}");
            var content = await response.Content.ReadAsStringAsync();

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK, $"API returned {response.StatusCode} with body: {content}");

            var result = JsonSerializer.Deserialize<List<AuditTrailDto>>(content, _jsonOptions);
            result.Should().NotBeNull();
            result.Should().HaveCount(1);
            result![0].PrimaryKey.Should().Be(primaryKey);
        }

        [Fact]
        public async Task GetAuditPurgePreview_Returns200Ok_WithPreviewDto()
        {
            // Arrange
            var auditService = Substitute.For<IAuditService>();
            var request = new PurgeAuditsRequest { RetentionDays = 90 };
            var expectedPreview = new PurgeAuditsPreviewDto
            {
                AuditTrailsCount = 42,
                TotalAuditsInDb = 50,
                RetentionDays = 90,
                CutoffDateUtc = DateTime.UtcNow.AddDays(-90)
            };

            auditService.GetPurgePreviewAsync(Arg.Any<PurgeAuditsRequest>(), Arg.Any<CancellationToken>())
                .Returns(expectedPreview);

            var client = CreateClientWithMock(auditService);

            // Act
            var response = await client.PostAsJsonAsync("/api/audits/purge/preview", request);
            var content = await response.Content.ReadAsStringAsync();

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK, $"API returned {response.StatusCode} with body: {content}");

            var result = JsonSerializer.Deserialize<PurgeAuditsPreviewDto>(content, _jsonOptions);
            result.Should().NotBeNull();
            result!.AuditTrailsCount.Should().Be(42);
            result.TotalAuditsInDb.Should().Be(50);
        }

        [Fact]
        public async Task PurgeAudits_Returns200Ok_WithResultDto()
        {
            // Arrange
            var auditService = Substitute.For<IAuditService>();
            var request = new PurgeAuditsRequest { RetentionDays = 60 };
            var expectedResult = new PurgeAuditsResultDto
            {
                DeletedCount = 150,
                CutoffDateUtc = DateTime.UtcNow.AddDays(-60),
                Message = "Purge réussie"
            };

            auditService.PurgeAuditsAsync(Arg.Any<PurgeAuditsRequest>(), Arg.Any<CancellationToken>())
                .Returns(expectedResult);

            var client = CreateClientWithMock(auditService);

            // Act
            var response = await client.PostAsJsonAsync("/api/audits/purge", request);
            var content = await response.Content.ReadAsStringAsync();

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK, $"API returned {response.StatusCode} with body: {content}");

            var result = JsonSerializer.Deserialize<PurgeAuditsResultDto>(content, _jsonOptions);
            result.Should().NotBeNull();
            result!.DeletedCount.Should().Be(150);
        }
    }
}
