using App.Server;
using App.Application.Common.Models;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Security;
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
using NSubstitute.ExceptionExtensions;
using Serilog;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Media
{
    // FIX 1: Restored the Fake Policy Evaluator
    public class MediaFakePolicyEvaluator : IPolicyEvaluator
    {
        public virtual Task<AuthenticateResult> AuthenticateAsync(AuthorizationPolicy policy, HttpContext context)
        {
            var principal = new ClaimsPrincipal();
            principal.AddIdentity(new ClaimsIdentity(new[] {
                new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.Name, "TestUser"),
                new Claim("Permission", Permissions.Media.Upload),
                new Claim("Permission", Permissions.Media.View),
                new Claim("Permission", Permissions.Media.Delete),
                new Claim("Permission", Permissions.Media.Archive),
                new Claim(ClaimTypes.Role, "Admin")
            }, "FakeScheme"));

            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal,
                new AuthenticationProperties(), "FakeScheme")));
        }

        public virtual Task<PolicyAuthorizationResult> AuthorizeAsync(AuthorizationPolicy policy, AuthenticateResult authenticationResult, HttpContext context, object resource)
        {
            return Task.FromResult(PolicyAuthorizationResult.Success());
        }
    }

    public class MediaEndpointsTests : IClassFixture<CustomWebApplicationFactory<Program>>
    {
        private readonly CustomWebApplicationFactory<Program> _factory;

        private static readonly JsonSerializerOptions _jsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
            Converters = { new JsonStringEnumConverter() }
        };

        public MediaEndpointsTests(CustomWebApplicationFactory<Program> factory)
        {
            Log.Logger = new LoggerConfiguration()
                .MinimumLevel.Debug()
                .WriteTo.Console()
                .CreateBootstrapLogger();

            _factory = factory;
        }

        // FIX 2: Factory now takes the split interfaces
        private static WebApplicationFactory<Program> CreateFactoryWithMock(
            CustomWebApplicationFactory<Program> baseFactory,
            IMediaCommandService? cmdService = null,
            IMediaQueryService? qryService = null,
            IMediaStreamService? strmService = null)
        {
            return baseFactory.WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    // Remove old monolith registration if it exists, and remove the interfaces
                    services.RemoveAll<IMediaCommandService>();
                    services.RemoveAll<IMediaQueryService>();
                    services.RemoveAll<IMediaStreamService>();
                    services.RemoveAll<IPolicyEvaluator>();

                    if (cmdService != null) services.AddScoped(_ => cmdService);
                    if (qryService != null) services.AddScoped(_ => qryService);
                    if (strmService != null) services.AddScoped(_ => strmService);

                    services.AddSingleton<IPolicyEvaluator, MediaFakePolicyEvaluator>();
                });
            });
        }

        [Fact]
        public async Task UploadMedia_ValidFileAndHeader_ReturnsOkWithMediaAsset()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();
            var expectedAsset = new MediaAsset
            {
                Id = assetId,
                OriginalFileName = "test.jpg",
                ContentType = "image/jpeg",
                ModuleContext = "General",
                Path = "uploads/test.webp",
                SizeBytes = 100,
                Status = MediaProcessingStatus.Processing
            };

            cmdService.UploadFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
                .Returns(expectedAsset);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

            byte[] jpegBytes = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46 };
            var byteContent = new ByteArrayContent(jpegBytes);
            byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");

            var formData = new MultipartFormDataContent();
            formData.Add(byteContent, "file", "test.jpg");

            var response = await client.PostAsync("/api/media/upload?moduleContext=General", formData);

            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var result = await response.Content.ReadFromJsonAsync<MediaAsset>(_jsonOptions);

            result.Should().NotBeNull();
            result!.Id.Should().Be(assetId);
            result.OriginalFileName.Should().Be("test.jpg");
            result.Status.Should().Be(MediaProcessingStatus.Processing);
        }

        [Fact]
        public async Task UploadMedia_Response_SerializesStatusAsString()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();
            var expectedAsset = new MediaAsset
            {
                Id = assetId,
                OriginalFileName = "test.jpg",
                Status = MediaProcessingStatus.Processing
            };

            cmdService.UploadFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
                .Returns(expectedAsset);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

            byte[] jpegBytes = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46 };
            var byteContent = new ByteArrayContent(jpegBytes);
            byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");

            var formData = new MultipartFormDataContent();
            formData.Add(byteContent, "file", "test.jpg");

            var response = await client.PostAsync("/api/media/upload", formData);

            var jsonString = await response.Content.ReadAsStringAsync();
            var jsonNode = JsonNode.Parse(jsonString);

            jsonNode!["status"]!.GetValue<string>().Should().Be("Processing");
        }

        [Fact]
        public async Task UploadMedia_InvalidMagicBytes_ReturnsBadRequest()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

            byte[] invalidHeaderBytes = new byte[] { 0x00, 0x00, 0x00, 0x00 };
            var byteContent = new ByteArrayContent(invalidHeaderBytes);
            byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");

            var formData = new MultipartFormDataContent();
            formData.Add(byteContent, "file", "fake.jpg");

            var response = await client.PostAsync("/api/media/upload", formData);
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task UploadMedia_DisallowedFileExtension_ReturnsBadRequest()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

            var byteContent = new ByteArrayContent(new byte[] { 0x4D, 0x5A, 0x90, 0x00 });
            byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("application/x-msdownload");

            var formData = new MultipartFormDataContent();
            formData.Add(byteContent, "file", "malicious.exe");

            var response = await client.PostAsync("/api/media/upload", formData);
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task AddExternalMedia_ValidRequest_ReturnsOk()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();
            var expectedAsset = new MediaAsset
            {
                Id = assetId,
                Path = "https://example.com/image.jpg",
                IsExternal = true,
                ModuleContext = "RealEstate",
                Status = MediaProcessingStatus.Ready
            };

            cmdService.AddExternalLinkAsync(Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
                .Returns(expectedAsset);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();
            var request = new ExternalLinkRequest("https://example.com/image.jpg", "RealEstate");

            var response = await client.PostAsJsonAsync("/api/media/external", request);

            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var result = await response.Content.ReadFromJsonAsync<MediaAsset>(_jsonOptions);

            result.Should().NotBeNull();
            result!.Id.Should().Be(assetId);
            result.IsExternal.Should().BeTrue();
            result.Status.Should().Be(MediaProcessingStatus.Ready);
        }

        [Fact]
        public async Task AddExternalMedia_EmptyUrl_ReturnsBadRequest()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();
            var request = new ExternalLinkRequest("", "General");

            var response = await client.PostAsJsonAsync("/api/media/external", request);
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task StreamMedia_ExistingAsset_ReturnsStreamResult()
        {
            var strmService = Substitute.For<IMediaStreamService>();
            var assetId = Guid.NewGuid();
            var dummyStream = new MemoryStream("dummy stream content"u8.ToArray());

            strmService.GetMediaStreamAsync(assetId, Arg.Any<CancellationToken>())
                .Returns((dummyStream, "image/jpeg", "testfile.jpg", false));

            var client = CreateFactoryWithMock(_factory, strmService: strmService).CreateClient();
            var response = await client.GetAsync($"/api/media/{assetId}/stream");

            response.StatusCode.Should().BeOneOf(HttpStatusCode.OK, HttpStatusCode.PartialContent);
            response.Content.Headers.ContentType?.MediaType.Should().Be("image/jpeg");

            // Fix: Remove outer escaped quotes from the expectation
            response.Content.Headers.ContentDisposition?.FileName.Should().Be("testfile.jpg");
        }

        [Fact]
        public async Task StreamMedia_NonExistentAsset_ReturnsNotFound()
        {
            var strmService = Substitute.For<IMediaStreamService>();
            var assetId = Guid.NewGuid();

            strmService.GetMediaStreamAsync(assetId, Arg.Any<CancellationToken>())
                .ThrowsAsync(new FileNotFoundException("Media asset not found."));

            var client = CreateFactoryWithMock(_factory, strmService: strmService).CreateClient();
            var response = await client.GetAsync($"/api/media/{assetId}/stream");

            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task DeleteMedia_ExistingAsset_ReturnsNoContent()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();

            cmdService.SoftDeleteFileAsync(assetId, Arg.Any<bool>(), Arg.Any<CancellationToken>())
                .Returns(true);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();
            var response = await client.DeleteAsync($"/api/media/{assetId}");

            response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        }

        [Fact]
        public async Task DeleteMedia_NonExistentAsset_ReturnsNotFound()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();

            cmdService.SoftDeleteFileAsync(assetId, Arg.Any<bool>(), Arg.Any<CancellationToken>())
                .Returns(false);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();
            var response = await client.DeleteAsync($"/api/media/{assetId}");

            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task GetPagedMedia_ReturnsOkWithPagedAssets()
        {
            var qryService = Substitute.For<IMediaQueryService>();
            var expectedAssets = new List<MediaAsset>
            {
                new MediaAsset
                {
                    Id = Guid.NewGuid(),
                    OriginalFileName = "file1.png",
                    Path = "uploads/file1.png",
                    Status = MediaProcessingStatus.Ready
                }
            };

            var assetsJson = JsonSerializer.Serialize(expectedAssets, _jsonOptions);
            var wrapperJson = $"{{\"Items\":{assetsJson},\"TotalCount\":1,\"TotalPages\":1}}";
            var pagedResult = JsonSerializer.Deserialize<PagedResult<MediaAsset>>(wrapperJson, _jsonOptions)!;

            qryService.GetPagedAsync(Arg.Any<GetMediaPagedRequest>(), Arg.Any<CancellationToken>())
                .Returns(pagedResult);

            var client = CreateFactoryWithMock(_factory, qryService: qryService).CreateClient();
            var response = await client.GetAsync("/api/media?page=1&pageSize=10");

            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var jsonStr = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<JsonNode>(jsonStr, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

            result.Should().NotBeNull();
            var itemsArray = result!["items"]?.AsArray() ?? result!["Items"]?.AsArray();
            itemsArray.Should().NotBeNull();
            itemsArray!.Count.Should().Be(1);
        }

        [Fact]
        public async Task CheckMediaUsage_ReturnsUsageDetails()
        {
            var qryService = Substitute.For<IMediaQueryService>();
            var assetId = Guid.NewGuid();
            var usage = new MediaUsageResult(true, new List<string> { "Projet 'Test' (Image principale)" });

            qryService.CheckMediaUsageAsync(assetId, Arg.Any<CancellationToken>())
                .Returns(usage);

            var client = CreateFactoryWithMock(_factory, qryService: qryService).CreateClient();
            var response = await client.GetAsync($"/api/media/{assetId}/usage");

            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var result = await response.Content.ReadFromJsonAsync<MediaUsageResult>(_jsonOptions);
            result.Should().NotBeNull();
            result!.IsInUse.Should().BeTrue();
            result.Usages.Should().ContainSingle().Which.Should().Contain("Projet 'Test'");
        }

        [Fact]
        public async Task RestoreMedia_ReturnsOkWithRestoredAsset()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();
            var restoredAsset = new MediaAsset
            {
                Id = assetId,
                OriginalFileName = "restored.jpg",
                IsActive = true
            };

            cmdService.RestoreFileAsync(assetId, Arg.Any<CancellationToken>())
                .Returns(restoredAsset);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();
            var response = await client.PostAsync($"/api/media/{assetId}/restore", null);

            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var result = await response.Content.ReadFromJsonAsync<MediaAsset>(_jsonOptions);
            result.Should().NotBeNull();
            result!.IsActive.Should().BeTrue();
        }

        [Fact]
        public async Task PermanentDelete_Success_ReturnsNoContent()
        {
            var cmdService = Substitute.For<IMediaCommandService>();
            var assetId = Guid.NewGuid();

            cmdService.PermanentDeleteFileAsync(assetId, Arg.Any<bool>(), Arg.Any<CancellationToken>())
                .Returns(true);

            var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();
            var response = await client.DeleteAsync($"/api/media/{assetId}/permanent");

            response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        }
    }
}