using FluentAssertions;
using Microsoft.Extensions.Configuration;
using MockQueryable;
using MockQueryable.NSubstitute;
using App.Application.Common.Models;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities;
using App.Infrastructure.Services.Media;
using NSubstitute;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Media;

public class MediaServiceTests
{
    private readonly IRepository<MediaAsset> _repositoryMock;
    private readonly IStorageProviderResolver _storageResolverMock;
    private readonly IConfiguration _configuration;
    private readonly IMediaQueue _mediaQueueMock;
    private readonly IMediaQueryService _queryServiceMock;
    private readonly IStorageProvider _storageProviderMock;

    public MediaServiceTests()
    {
        _repositoryMock = Substitute.For<IRepository<MediaAsset>>();
        _storageResolverMock = Substitute.For<IStorageProviderResolver>();
        _mediaQueueMock = Substitute.For<IMediaQueue>();
        _queryServiceMock = Substitute.For<IMediaQueryService>();
        _storageProviderMock = Substitute.For<IStorageProvider>();
        _storageResolverMock.GetProvider(Arg.Any<string>()).Returns(_storageProviderMock);
        _configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string> { { "MediaSettings:StorageQuotaBytes", "104857600" } }!).Build();
    }

    [Fact]
    public async Task CommandService_UploadFile_EnqueuesJob_And_CreatesStagingFile()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock);
        _storageResolverMock.GetActiveProviderNameAsync().Returns("Local");
        _repositoryMock.AsQueryable(default).ReturnsForAnyArgs(new List<MediaAsset>().BuildMock());
        using var testStream = new MemoryStream(new byte[100]);
        var result = await cmdService.UploadFileAsync(testStream, "test.jpg", "image/jpeg", "General");

        result.Should().NotBeNull();
        result.Status.Should().Be(MediaProcessingStatus.Processing);

        await _mediaQueueMock.Received(1).EnqueueAsync(Arg.Is<MediaProcessingJob>(j => j.AssetId == result.Id), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CommandService_UploadFile_ExceedsQuota_ThrowsException()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock);

        var mockQueryable = new List<MediaAsset>
        {
            new MediaAsset { SizeBytes = 104857599, IsExternal = false }
        }.BuildMock();

        _repositoryMock.AsQueryable(default).ReturnsForAnyArgs(mockQueryable);

        using var massiveStream = new MemoryStream(new byte[5]);

        var act = async () => await cmdService.UploadFileAsync(massiveStream, "test.jpg", "image/jpeg", "General");
        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("Storage quota exceeded.");
    }

    [Fact]
    public async Task SoftDeleteFile_AssetDoesNotExist_ReturnsFalse()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock, _queryServiceMock);
        var assetId = Guid.NewGuid();
        _repositoryMock.GetByIdAsync(assetId, Arg.Any<bool>(), Arg.Any<bool>(), Arg.Any<CancellationToken>())
            .Returns((MediaAsset?)null);

        var result = await cmdService.SoftDeleteFileAsync(assetId);

        result.Should().BeFalse();
    }

    [Fact]
    public async Task SoftDeleteFile_AssetInUse_WithoutForce_ThrowsException()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock, _queryServiceMock);
        var assetId = Guid.NewGuid();
        var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Ready, IsActive = true };

        _repositoryMock.GetByIdAsync(assetId, Arg.Any<bool>(), Arg.Any<bool>(), Arg.Any<CancellationToken>())
            .Returns(asset);

        _queryServiceMock.CheckMediaUsageAsync(assetId, Arg.Any<CancellationToken>())
            .Returns(new MediaUsageResult(true, new List<string> { "Projet 'Les Oliviers' (Hero)" }));

        var act = async () => await cmdService.SoftDeleteFileAsync(assetId, force: false);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*actuellement utilisé*");
    }

    [Fact]
    public async Task SoftDeleteFile_AssetInUse_WithForce_SoftDeletesSuccessfully()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock, _queryServiceMock);
        var assetId = Guid.NewGuid();
        var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Ready, IsActive = true };

        _repositoryMock.GetByIdAsync(assetId, Arg.Any<bool>(), Arg.Any<bool>(), Arg.Any<CancellationToken>())
            .Returns(asset);

        var result = await cmdService.SoftDeleteFileAsync(assetId, force: true);

        result.Should().BeTrue();
        asset.IsActive.Should().BeFalse();
        await _repositoryMock.Received(1).UpdateAsync(asset, Arg.Any<CancellationToken>());
        await _repositoryMock.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task RestoreFile_ArchivedAsset_SetsIsActiveTrue()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock, _queryServiceMock);
        var assetId = Guid.NewGuid();
        var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Ready, IsActive = false };

        _repositoryMock.GetByIdAsync(assetId, Arg.Any<bool>(), true, Arg.Any<CancellationToken>())
            .Returns(asset);

        var result = await cmdService.RestoreFileAsync(assetId);

        result.Should().NotBeNull();
        result!.IsActive.Should().BeTrue();
        await _repositoryMock.Received(1).UpdateAsync(asset, Arg.Any<CancellationToken>());
        await _repositoryMock.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task PermanentDelete_AssetInUse_ThrowsException()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock, _queryServiceMock);
        var assetId = Guid.NewGuid();
        var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Ready, IsActive = false, Path = "test.webp", ProviderName = "Local" };

        _repositoryMock.GetByIdAsync(assetId, Arg.Any<bool>(), true, Arg.Any<CancellationToken>())
            .Returns(asset);

        _queryServiceMock.CheckMediaUsageAsync(assetId, Arg.Any<CancellationToken>())
            .Returns(new MediaUsageResult(true, new List<string> { "Lot 'F3' (Plan)" }));

        var act = async () => await cmdService.PermanentDeleteFileAsync(assetId);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Impossible de supprimer définitivement*");
    }

    [Fact]
    public async Task PermanentDelete_AssetNotInUse_DeletesPhysicalAndRecord()
    {
        var cmdService = new MediaCommandService(_repositoryMock, _storageResolverMock, _configuration, _mediaQueueMock, _queryServiceMock);
        var assetId = Guid.NewGuid();
        var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Ready, IsActive = false, Path = "test.webp", ProviderName = "Local", IsExternal = false };

        _repositoryMock.GetByIdAsync(assetId, Arg.Any<bool>(), true, Arg.Any<CancellationToken>())
            .Returns(asset);

        _queryServiceMock.CheckMediaUsageAsync(assetId, Arg.Any<CancellationToken>())
            .Returns(new MediaUsageResult(false, new List<string>()));

        _repositoryMock.HardDeleteAsync(assetId, Arg.Any<CancellationToken>())
            .Returns(true);

        var result = await cmdService.PermanentDeleteFileAsync(assetId);

        result.Should().BeTrue();
        await _storageProviderMock.Received(1).DeleteFileAsync("test.webp");
        await _repositoryMock.Received(1).HardDeleteAsync(assetId, Arg.Any<CancellationToken>());
        await _repositoryMock.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }
}
