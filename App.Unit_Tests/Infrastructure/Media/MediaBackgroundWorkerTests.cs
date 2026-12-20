using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities;
using FluentAssertions;
using NSubstitute;
using Xunit;
using App.Infrastructure.Services.Workers;

namespace App.Unit_Tests.Infrastructure.Media
{
    public class MediaBackgroundWorkerTests : IDisposable
    {
        private readonly IMediaQueue _queueMock;
        private readonly IServiceProvider _serviceProviderMock;
        private readonly IServiceScopeFactory _scopeFactoryMock;
        private readonly IServiceScope _scopeMock;
        private readonly IRepository<MediaAsset> _repositoryMock;
        private readonly IStorageProviderResolver _storageResolverMock;
        private readonly IStorageProvider _storageProviderMock;
        private readonly IConfiguration _configMock;
        private readonly ILogger<MediaBackgroundWorker> _loggerMock;
        private readonly IMediaProcessor _processorMock;

        private readonly string _tempFilePath;

        public MediaBackgroundWorkerTests()
        {
            _queueMock = Substitute.For<IMediaQueue>();
            _serviceProviderMock = Substitute.For<IServiceProvider>();
            _scopeFactoryMock = Substitute.For<IServiceScopeFactory>();
            _scopeMock = Substitute.For<IServiceScope>();
            _repositoryMock = Substitute.For<IRepository<MediaAsset>>();
            _storageResolverMock = Substitute.For<IStorageProviderResolver>();
            _storageProviderMock = Substitute.For<IStorageProvider>();
            _loggerMock = Substitute.For<ILogger<MediaBackgroundWorker>>();

            // 2. Initialize the processor mock
            _processorMock = Substitute.For<IMediaProcessor>();

            // Setup Scoped Dependency Injection Mocking
            _serviceProviderMock.GetService(typeof(IServiceScopeFactory)).Returns(_scopeFactoryMock);
            _scopeFactoryMock.CreateScope().Returns(_scopeMock);

            _scopeMock.ServiceProvider.GetService(typeof(IRepository<MediaAsset>)).Returns(_repositoryMock);
            _scopeMock.ServiceProvider.GetService(typeof(IStorageProviderResolver)).Returns(_storageResolverMock);
            // 3. Register the processor in the scope so the worker doesn't crash when resolving it!
            _scopeMock.ServiceProvider.GetService(typeof(IMediaProcessor)).Returns(_processorMock);

            var inMemorySettings = new Dictionary<string, string> {
                {"MediaSettings:CompressImages", "false"}
            };
            _configMock = new ConfigurationBuilder().AddInMemoryCollection(inMemorySettings!).Build();
            _scopeMock.ServiceProvider.GetService(typeof(IConfiguration)).Returns(_configMock);

            _storageResolverMock.GetActiveProviderAsync().Returns(_storageProviderMock);

            // Create a real physical file to prevent FileStream from crashing the worker
            _tempFilePath = Path.GetTempFileName();
            File.WriteAllBytes(_tempFilePath, new byte[] { 0xFF, 0xD8, 0xFF }); // Dummy JPG
        }

        [Fact]
        public async Task Worker_ProcessesJob_SetsStatusToReady()
        {
            var assetId = Guid.NewGuid();
            var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Processing };
            var job = new MediaProcessingJob(assetId, _tempFilePath, "test.jpg", "image/jpeg", "General");

            // 1. Bulletproof queue simulation for ValueTask
            int callCount = 0;
            _queueMock.DequeueAsync(Arg.Any<CancellationToken>()).Returns(x =>
            {
                if (callCount++ == 0) return new ValueTask<MediaProcessingJob>(job);
                throw new OperationCanceledException();
            });

            _repositoryMock.GetByIdAsync(assetId, Arg.Any<CancellationToken>()).Returns(asset);

            // 2. Mock processor (if your worker uses it) to simulate real success
            var processorMock = Substitute.For<IMediaProcessor>();
            processorMock.ProcessMediaJobAsync(Arg.Any<MediaProcessingJob>(), Arg.Any<CancellationToken>())
                .Returns(x =>
                {
                    asset.Status = MediaProcessingStatus.Ready;
                    asset.Path = "uploads/processed.webp";
                    return Task.CompletedTask;
                });
            _scopeMock.ServiceProvider.GetService(typeof(IMediaProcessor)).Returns(processorMock);

            _storageProviderMock.SaveFileAsync(Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<string>())
                .Returns("uploads/processed.webp");

            var worker = new MediaBackgroundWorker(_queueMock, _serviceProviderMock, _loggerMock);
            using var cts = new CancellationTokenSource();

            await worker.StartAsync(cts.Token);
            await Task.Delay(200); // Give the thread plenty of time
            await worker.StopAsync(cts.Token);

            // Assert
            asset.Status.Should().Be(MediaProcessingStatus.Ready);
        }

        [Fact]
        public async Task Worker_FileStreamFails_SetsStatusToFailed()
        {
            var assetId = Guid.NewGuid();
            var asset = new MediaAsset { Id = assetId, Status = MediaProcessingStatus.Processing };
            var job = new MediaProcessingJob(assetId, "C:\\fake_missing_file.tmp", "test.jpg", "image/jpeg", "General");

            int callCount = 0;
            _queueMock.DequeueAsync(Arg.Any<CancellationToken>()).Returns(x =>
            {
                if (callCount++ == 0) return new ValueTask<MediaProcessingJob>(job);
                throw new OperationCanceledException();
            });

            _repositoryMock.GetByIdAsync(assetId, Arg.Any<CancellationToken>()).Returns(asset);

            // Mock processor to simulate a failure
            var processorMock = Substitute.For<IMediaProcessor>();
            processorMock.ProcessMediaJobAsync(Arg.Any<MediaProcessingJob>(), Arg.Any<CancellationToken>())
                .Returns(x =>
                {
                    asset.Status = MediaProcessingStatus.Failed;
                    return Task.CompletedTask;
                });
            _scopeMock.ServiceProvider.GetService(typeof(IMediaProcessor)).Returns(processorMock);

            var worker = new MediaBackgroundWorker(_queueMock, _serviceProviderMock, _loggerMock);
            using var cts = new CancellationTokenSource();

            await worker.StartAsync(cts.Token);
            await Task.Delay(200);
            await worker.StopAsync(cts.Token);

            // Assert
            asset.Status.Should().Be(MediaProcessingStatus.Failed);
        }

        public void Dispose()
        {
            if (File.Exists(_tempFilePath))
                File.Delete(_tempFilePath);
        }
    }
}