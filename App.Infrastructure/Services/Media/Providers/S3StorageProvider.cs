using Amazon.S3;
using Amazon.S3.Model;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Settings;
using Microsoft.Extensions.Configuration;

namespace App.Infrastructure.Services.Media.Providers
{
    public class S3StorageProvider : IStorageProvider
    {
        private readonly IAmazonS3 _s3Client;
        private readonly string _bucketName;

        public S3StorageProvider(IConfiguration config, ISystemSettingsService? settingsService = null, IAmazonS3? s3Client = null)
        {
            var dbBucket = settingsService?.GetValueAsync("MediaSettings:S3:BucketName").GetAwaiter().GetResult();
            _bucketName = !string.IsNullOrWhiteSpace(dbBucket)
                ? dbBucket
                : config.GetValue<string>("MediaSettings:S3:BucketName", "app-uploads");

            if (s3Client != null)
            {
                _s3Client = s3Client;
            }
            else
            {
                var dbAccessKey = settingsService?.GetValueAsync("MediaSettings:S3:AccessKey").GetAwaiter().GetResult();
                var accessKey = !string.IsNullOrWhiteSpace(dbAccessKey)
                    ? dbAccessKey
                    : config.GetValue<string>("MediaSettings:S3:AccessKey");

                var dbSecretKey = settingsService?.GetValueAsync("MediaSettings:S3:SecretKey").GetAwaiter().GetResult();
                var secretKey = !string.IsNullOrWhiteSpace(dbSecretKey)
                    ? dbSecretKey
                    : config.GetValue<string>("MediaSettings:S3:SecretKey");

                var dbServiceUrl = settingsService?.GetValueAsync("MediaSettings:S3:ServiceURL").GetAwaiter().GetResult();
                var serviceUrl = !string.IsNullOrWhiteSpace(dbServiceUrl)
                    ? dbServiceUrl
                    : config.GetValue<string>("MediaSettings:S3:ServiceURL");

                var dbRegion = settingsService?.GetValueAsync("MediaSettings:S3:Region").GetAwaiter().GetResult();
                var region = !string.IsNullOrWhiteSpace(dbRegion)
                    ? dbRegion
                    : config.GetValue<string>("MediaSettings:S3:Region", "us-east-1");

                if (string.IsNullOrWhiteSpace(accessKey) || string.IsNullOrWhiteSpace(secretKey))
                    throw new ArgumentNullException("S3 Credentials are missing.");

                var s3Config = new AmazonS3Config();
                if (!string.IsNullOrWhiteSpace(serviceUrl) &&
                    Uri.TryCreate(serviceUrl, UriKind.Absolute, out var uri) &&
                    (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps) &&
                    !serviceUrl.Contains('<'))
                {
                    s3Config.ServiceURL = serviceUrl;
                }
                else
                {
                    s3Config.RegionEndpoint = Amazon.RegionEndpoint.GetBySystemName(region);
                }

                _s3Client = new AmazonS3Client(accessKey, secretKey, s3Config);
            }
        }

        public async Task<string> SaveFileAsync(Stream fileStream, string fileName, string moduleContext)
        {
            // STRICT SANITIZATION: Allow only alphanumeric, dash, and underscore
            var sanitizedContext = string.IsNullOrWhiteSpace(moduleContext)
                ? "general"
                : System.Text.RegularExpressions.Regex.Replace(moduleContext, @"[^a-zA-Z0-9_-]", "");

            if (string.IsNullOrEmpty(sanitizedContext)) sanitizedContext = "general";

            // Use the sanitized context in the path
            var objectKey = $"{sanitizedContext}/{Guid.NewGuid()}{Path.GetExtension(fileName).ToLowerInvariant()}";

            if (fileStream.CanSeek)
            {
                fileStream.Position = 0;
            }

            var request = new Amazon.S3.Model.PutObjectRequest
            {
                BucketName = _bucketName,
                Key = objectKey,
                InputStream = fileStream,
                AutoCloseStream = false
            };

            await _s3Client.PutObjectAsync(request);
            return objectKey;
        }

        public async Task<bool> DeleteFileAsync(string filePath)
        {
            try
            {
                var request = new Amazon.S3.Model.DeleteObjectRequest
                {
                    BucketName = _bucketName,
                    Key = filePath
                };

                await _s3Client.DeleteObjectAsync(request);
                return true;
            }
            catch (Amazon.S3.AmazonS3Exception ex) when (ex.ErrorCode == "NoSuchKey")
            {
                return false; // File didn't exist, which is an acceptable state for deletion
            }
            catch (Amazon.S3.AmazonS3Exception)
            {
                // Rethrow genuine configuration/auth/network errors instead of silently failing
                throw;
            }
        }

        public async Task<Stream?> GetFileStreamAsync(string filePath)
        {
            try
            {
                var request = new Amazon.S3.Model.GetObjectRequest
                {
                    BucketName = _bucketName,
                    Key = filePath
                };

                var response = await _s3Client.GetObjectAsync(request);
                // Return proxy stream to ensure the underlying GetObjectResponse is disposed when the stream closes
                return new S3ProxyStream(response.ResponseStream, response);
            }
            catch (Amazon.S3.AmazonS3Exception ex) when (ex.ErrorCode == "NoSuchKey")
            {
                return null;
            }
        }

        public Task<FileUrl> GetFileUrlAsync(string filePath)
        {
            var expiry = DateTime.UtcNow.AddHours(1);
            // Generate a secure URL valid for 1 hour
            var request = new Amazon.S3.Model.GetPreSignedUrlRequest
            {
                BucketName = _bucketName,
                Key = filePath,
                Expires = expiry
            };

            var url = _s3Client.GetPreSignedURL(request);
            return Task.FromResult(new FileUrl(url, true, expiry));
        }

        private sealed class S3ProxyStream : Stream
        {
            private readonly Stream _inner;
            private readonly IDisposable _response;

            public S3ProxyStream(Stream inner, IDisposable response)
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

            // FIX: Added missing DisposeAsync override for S3 Proxy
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
