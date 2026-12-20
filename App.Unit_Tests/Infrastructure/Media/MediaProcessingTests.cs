using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using NSubstitute;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.PixelFormats;
using System;
using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities;
using App.Infrastructure.Services.Workers;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Media;

public class MediaProcessingTests : IDisposable
{
    private readonly IMediaQueue _queueMock;
    private readonly IServiceProvider _serviceProviderMock;
    private readonly IServiceScopeFactory _scopeFactoryMock;
    private readonly IServiceScope _scopeMock;
    private readonly IRepository<MediaAsset> _repositoryMock;
    private readonly IStorageProviderResolver _storageResolverMock;
    private readonly IStorageProvider _storageProviderMock;
    private readonly IConfiguration _configMock;
    private readonly ILogger<MediaProcessor> _processorLoggerMock;
    private readonly ILogger<MediaBackgroundWorker> _workerLoggerMock;
    private readonly string _tempFilePath;

    public MediaProcessingTests()
    {
        _queueMock = Substitute.For<IMediaQueue>();
        _serviceProviderMock = Substitute.For<IServiceProvider>();
        _scopeFactoryMock = Substitute.For<IServiceScopeFactory>();
        _scopeMock = Substitute.For<IServiceScope>();
        _repositoryMock = Substitute.For<IRepository<MediaAsset>>();
        _storageResolverMock = Substitute.For<IStorageProviderResolver>();
        _storageProviderMock = Substitute.For<IStorageProvider>();
        _processorLoggerMock = Substitute.For<ILogger<MediaProcessor>>();
        _workerLoggerMock = Substitute.For<ILogger<MediaBackgroundWorker>>();

        _serviceProviderMock.GetService(typeof(IServiceScopeFactory)).Returns(_scopeFactoryMock);
        _scopeFactoryMock.CreateScope().Returns(_scopeMock);

        var inMemorySettings = new Dictionary<string, string> { { "MediaSettings:CompressImages", "false" } };
        _configMock = new ConfigurationBuilder().AddInMemoryCollection(inMemorySettings!).Build();

        _storageResolverMock.GetActiveProviderAsync().Returns(_storageProviderMock);
        _storageResolverMock.GetProvider(Arg.Any<string>()).Returns(_storageProviderMock);

        _tempFilePath = Path.GetTempFileName();
        File.WriteAllBytes(_tempFilePath, new byte[] { 0xFF, 0xD8, 0xFF });
    }

    [Fact]
    public async Task Processor_SuccessfullyProcesses_And_CleansUpTempFile()
    {
        var assetId = Guid.NewGuid();
        var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Processing, ProviderName = "Local" };
        var job = new MediaProcessingJob(assetId, _tempFilePath, "test.jpg", "image/jpeg", "General");

        _repositoryMock.GetByIdAsync(assetId, Arg.Any<CancellationToken>()).Returns(asset);
        _storageProviderMock.SaveFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>()).Returns("uploads/processed.webp");

        var processor = new MediaProcessor(_repositoryMock, _storageResolverMock, _configMock, _processorLoggerMock);

        await processor.ProcessMediaJobAsync(job, CancellationToken.None);

        asset.Status.Should().Be(MediaProcessingStatus.Ready);
        File.Exists(_tempFilePath).Should().BeFalse("Processor must delete temporary file after successful run to prevent disk leaks.");
    }

    [Fact]
    public async Task Processor_WithImageCompressionEnabled_ConvertsPictureToWebp_AndLimitsTo1920x1080()
    {
        var compressionConfig = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string>
        {
            { "MediaSettings:CompressImages", "true" },
            { "MediaSettings:ImageMaxWidth", "1920" },
            { "MediaSettings:ImageMaxHeight", "1080" },
            { "MediaSettings:ImageQuality", "90" }
        }!).Build();

        // Create a real 2560x1440 JPEG image
        var imageTempPath = Path.GetTempFileName();
        try
        {
            using (var testImg = new Image<Rgba32>(2560, 1440))
            {
                for (int y = 0; y < 10; y++)
                {
                    for (int x = 0; x < 10; x++)
                    {
                        testImg[x, y] = new Rgba32(200, 100, 50, 255);
                    }
                }
                using var fs = File.Create(imageTempPath);
                testImg.SaveAsJpeg(fs, new JpegEncoder());
            }

            var assetId = Guid.NewGuid();
            var asset = new MediaAsset
            {
                Id = assetId,
                Status = MediaProcessingStatus.Processing,
                OriginalFileName = "living_room.jpg",
                ProviderName = "Local"
            };
            var job = new MediaProcessingJob(assetId, imageTempPath, "living_room.jpg", "image/jpeg", "General");

            _repositoryMock.GetByIdAsync(assetId, Arg.Any<CancellationToken>()).Returns(asset);

            Stream? capturedStream = null;
            string? capturedFileName = null;

            _storageProviderMock.SaveFileAsync(
                Arg.Do<Stream>(s =>
                {
                    var ms = new MemoryStream();
                    s.CopyTo(ms);
                    ms.Position = 0;
                    capturedStream = ms;
                }),
                Arg.Do<string>(fn => capturedFileName = fn),
                Arg.Any<string>())
            .Returns("uploads/General/processed.webp");

            var processor = new MediaProcessor(_repositoryMock, _storageResolverMock, compressionConfig, _processorLoggerMock);

            await processor.ProcessMediaJobAsync(job, CancellationToken.None);

            asset.Status.Should().Be(MediaProcessingStatus.Ready);
            asset.Extension.Should().Be(".webp");
            asset.ContentType.Should().Be("image/webp");
            capturedFileName.Should().EndWith(".webp");
            capturedStream.Should().NotBeNull();

            // Verify that captured output is a WebP image sized down to max 1920x1080
            using (capturedStream)
            {
                using var loadedResult = await Image.LoadAsync(capturedStream!);
                loadedResult.Metadata.DecodedImageFormat.Should().Be(WebpFormat.Instance);
                loadedResult.Width.Should().Be(1920);
                loadedResult.Height.Should().Be(1080);
            }

            File.Exists(imageTempPath).Should().BeFalse("Temp file should be deleted after processing.");
        }
        finally
        {
            if (File.Exists(imageTempPath)) File.Delete(imageTempPath);
        }
    }

    [Fact]
    public async Task Processor_MissingAssetInDB_CleansUpTempFile_And_EarlyExits()
    {
        var assetId = Guid.NewGuid();
        var job = new MediaProcessingJob(assetId, _tempFilePath, "test.jpg", "image/jpeg", "General");

        // Simulate DB race condition where asset never commits
        _repositoryMock.GetByIdAsync(assetId, Arg.Any<CancellationToken>()).Returns((MediaAsset?)null);

        var processor = new MediaProcessor(_repositoryMock, _storageResolverMock, _configMock, _processorLoggerMock);

        await processor.ProcessMediaJobAsync(job, CancellationToken.None);

        File.Exists(_tempFilePath).Should().BeFalse("Processor MUST delete temp file even if the DB record is permanently missing.");
    }

    public void Dispose()
    {
        if (File.Exists(_tempFilePath)) File.Delete(_tempFilePath);
    }
}
