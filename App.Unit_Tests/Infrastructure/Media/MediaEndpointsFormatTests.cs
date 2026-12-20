using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using NSubstitute;
using System;
using System.IO;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading;
using System.Threading.Tasks;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Domain.Entities;
using App.Server;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Media;

public class MediaEndpointsFormatTests : IClassFixture<CustomWebApplicationFactory<Program>>
{
    private readonly CustomWebApplicationFactory<Program> _factory;

    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public MediaEndpointsFormatTests(CustomWebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private static WebApplicationFactory<Program> CreateFactoryWithMock(
        CustomWebApplicationFactory<Program> baseFactory,
        IMediaCommandService? cmdService = null)
    {
        return baseFactory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureServices(services =>
            {
                if (cmdService != null)
                {
                    services.RemoveAll<IMediaCommandService>();
                    services.AddScoped(_ => cmdService);
                }
            });
        });
    }

    [Fact]
    public async Task UploadMedia_ValidPngFile_ReturnsOk()
    {
        var cmdService = Substitute.For<IMediaCommandService>();
        var assetId = Guid.NewGuid();
        var expectedAsset = new MediaAsset
        {
            Id = assetId,
            OriginalFileName = "test.png",
            ContentType = "image/png",
            ModuleContext = "General",
            Path = "uploads/test.webp",
            SizeBytes = 200,
            Status = MediaProcessingStatus.Processing
        };

        cmdService.UploadFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(expectedAsset);

        var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

        byte[] pngBytes = new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D };
        var byteContent = new ByteArrayContent(pngBytes);
        byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");

        var formData = new MultipartFormDataContent();
        formData.Add(byteContent, "file", "test.png");

        var response = await client.PostAsync("/api/media/upload?moduleContext=General", formData);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var result = await response.Content.ReadFromJsonAsync<MediaAsset>(_jsonOptions);
        result.Should().NotBeNull();
        result!.OriginalFileName.Should().Be("test.png");
    }

    [Fact]
    public async Task UploadMedia_ValidWebpFile_ReturnsOk()
    {
        var cmdService = Substitute.For<IMediaCommandService>();
        var assetId = Guid.NewGuid();
        var expectedAsset = new MediaAsset
        {
            Id = assetId,
            OriginalFileName = "test.webp",
            ContentType = "image/webp",
            ModuleContext = "General",
            Path = "uploads/test.webp",
            SizeBytes = 150,
            Status = MediaProcessingStatus.Processing
        };

        cmdService.UploadFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(expectedAsset);

        var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

        // RIFF....WEBP
        byte[] webpBytes = new byte[] { 0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50 };
        var byteContent = new ByteArrayContent(webpBytes);
        byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/webp");

        var formData = new MultipartFormDataContent();
        formData.Add(byteContent, "file", "test.webp");

        var response = await client.PostAsync("/api/media/upload?moduleContext=General", formData);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var result = await response.Content.ReadFromJsonAsync<MediaAsset>(_jsonOptions);
        result.Should().NotBeNull();
        result!.OriginalFileName.Should().Be("test.webp");
    }

    [Fact]
    public async Task UploadMedia_ValidBmpFile_ReturnsOk()
    {
        var cmdService = Substitute.For<IMediaCommandService>();
        var assetId = Guid.NewGuid();
        var expectedAsset = new MediaAsset
        {
            Id = assetId,
            OriginalFileName = "test.bmp",
            ContentType = "image/bmp",
            ModuleContext = "General",
            Path = "uploads/test.webp",
            SizeBytes = 300,
            Status = MediaProcessingStatus.Processing
        };

        cmdService.UploadFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(expectedAsset);

        var client = CreateFactoryWithMock(_factory, cmdService: cmdService).CreateClient();

        // BM
        byte[] bmpBytes = new byte[] { 0x42, 0x4D, 0x36, 0x00, 0x00, 0x00, 0x00, 0x00 };
        var byteContent = new ByteArrayContent(bmpBytes);
        byteContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/bmp");

        var formData = new MultipartFormDataContent();
        formData.Add(byteContent, "file", "test.bmp");

        var response = await client.PostAsync("/api/media/upload?moduleContext=General", formData);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var result = await response.Content.ReadFromJsonAsync<MediaAsset>(_jsonOptions);
        result.Should().NotBeNull();
        result!.OriginalFileName.Should().Be("test.bmp");
    }
}
