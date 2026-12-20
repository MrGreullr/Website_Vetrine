using Azure.Storage.Blobs;
using Azure.Storage.Sas;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Settings;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Concurrent;
using System.IO;
using System.Threading.Tasks;

namespace App.Infrastructure.Services.Media.Providers
{
    public class AzureBlobStorageProvider : IStorageProvider
    {
        private static readonly ConcurrentDictionary<string, bool> _ensuredContainers = new();
        private readonly BlobServiceClient _blobServiceClient;
        private readonly string _containerName;

        public AzureBlobStorageProvider(IConfiguration config, ISystemSettingsService? settingsService = null, BlobServiceClient? blobServiceClient = null)
        {
            var dbContainer = settingsService?.GetValueAsync("MediaSettings:Azure:ContainerName").GetAwaiter().GetResult();
            _containerName = !string.IsNullOrWhiteSpace(dbContainer)
                ? dbContainer
                : config.GetValue<string>("MediaSettings:AzureBlob:ContainerName")
                  ?? config.GetValue<string>("MediaSettings:Azure:ContainerName", "app-uploads");

            if (blobServiceClient != null)
            {
                _blobServiceClient = blobServiceClient;
            }
            else
            {
                var dbConn = settingsService?.GetValueAsync("MediaSettings:Azure:ConnectionString").GetAwaiter().GetResult();
                var connectionString = !string.IsNullOrWhiteSpace(dbConn)
                    ? dbConn
                    : config.GetValue<string>("MediaSettings:AzureBlob:ConnectionString")
                      ?? config.GetValue<string>("MediaSettings:Azure:ConnectionString")
                      ?? throw new ArgumentNullException("Azure Blob ConnectionString is missing.");

                _blobServiceClient = new BlobServiceClient(connectionString);
            }
        }

        private async Task EnsureContainerExistsAsync(BlobContainerClient containerClient)
        {
            if (_ensuredContainers.TryGetValue(_containerName, out var ensured) && ensured)
                return;

            await containerClient.CreateIfNotExistsAsync();
            _ensuredContainers[_containerName] = true;
        }

        public async Task<string> SaveFileAsync(Stream fileStream, string fileName, string moduleContext)
        {
            var containerClient = _blobServiceClient.GetBlobContainerClient(_containerName);
            await EnsureContainerExistsAsync(containerClient);

            // STRICT SANITIZATION: Allow only alphanumeric, dash, and underscore
            var sanitizedContext = string.IsNullOrWhiteSpace(moduleContext)
                ? "general"
                : System.Text.RegularExpressions.Regex.Replace(moduleContext, @"[^a-zA-Z0-9_-]", "");

            if (string.IsNullOrEmpty(sanitizedContext)) sanitizedContext = "general";

            // Use the sanitized context in the path
            var blobPath = $"{sanitizedContext}/{Guid.NewGuid()}{Path.GetExtension(fileName).ToLowerInvariant()}";
            var blobClient = containerClient.GetBlobClient(blobPath);

            if (fileStream.CanSeek)
            {
                fileStream.Position = 0;
            }

            await blobClient.UploadAsync(fileStream, overwrite: true);

            return blobPath;
        }

        public async Task<bool> DeleteFileAsync(string filePath)
        {
            var containerClient = _blobServiceClient.GetBlobContainerClient(_containerName);
            var blobClient = containerClient.GetBlobClient(filePath);

            var response = await blobClient.DeleteIfExistsAsync();
            return response.Value;
        }

        public async Task<Stream?> GetFileStreamAsync(string filePath)
        {
            var containerClient = _blobServiceClient.GetBlobContainerClient(_containerName);
            var blobClient = containerClient.GetBlobClient(filePath);

            if (!await blobClient.ExistsAsync()) return null;

            var response = await blobClient.DownloadStreamingAsync();
            return new AzureProxyStream(response.Value.Content, response.Value);
        }

        public Task<FileUrl> GetFileUrlAsync(string filePath)
        {
            var containerClient = _blobServiceClient.GetBlobContainerClient(_containerName);
            var blobClient = containerClient.GetBlobClient(filePath);

            if (!blobClient.CanGenerateSasUri)
                return Task.FromResult(new FileUrl(blobClient.Uri.ToString(), false, null));

            // Generate a Pre-signed URL valid for 1 hour to prevent public hotlinking
            var expiry = DateTimeOffset.UtcNow.AddHours(1);
            var sasBuilder = new BlobSasBuilder
            {
                BlobContainerName = _containerName,
                BlobName = filePath,
                Resource = "b",
                ExpiresOn = expiry
            };
            sasBuilder.SetPermissions(BlobSasPermissions.Read);

            var sasUri = blobClient.GenerateSasUri(sasBuilder);
            return Task.FromResult(new FileUrl(sasUri.ToString(), true, expiry));
        }
        private sealed class AzureProxyStream : Stream
        {   
            private readonly Stream _inner;
            private readonly IDisposable _response;

            public AzureProxyStream(Stream inner, IDisposable response)
            {
                _inner = inner;
                _response = response;
            }

            public override bool CanRead => _inner.CanRead;
            public override bool CanSeek => _inner.CanSeek;
            public override bool CanWrite => _inner.CanWrite;
            public override long Length => _inner.Length;
            public override long Position { get => _inner.Position; set => _inner.Position = value; }
            public override void Flush() => _inner.Flush();
            public override int Read(byte[] buffer, int offset, int count) => _inner.Read(buffer, offset, count);
            public override long Seek(long offset, SeekOrigin origin) => _inner.Seek(offset, origin);
            public override void SetLength(long value) => _inner.SetLength(value);
            public override void Write(byte[] buffer, int offset, int count) => _inner.Write(buffer, offset, count);

            protected override void Dispose(bool disposing)
            {
                if (disposing)
                {
                    _inner.Dispose();
                    _response.Dispose();
                }
                base.Dispose(disposing);
            }

            public override async ValueTask DisposeAsync()
            {
                await _inner.DisposeAsync();
                _response.Dispose();
                GC.SuppressFinalize(this);
                await base.DisposeAsync();
            }
        }
    }
}