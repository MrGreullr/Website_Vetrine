using Azure.Storage.Blobs;
using Amazon.S3;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using App.Application.Interfaces.Media.Providers;
using App.Domain.Entities;
using App.Infrastructure.Services.Media;
using App.Infrastructure.Services.Media.Providers;
using App.Infrastructure.Services.Workers;

namespace App.Application.Interfaces.Media
{
    public static class MediaStorageServiceCollectionExtensions
    {
        public static IServiceCollection AddMediaStorageProviders(this IServiceCollection services, IConfiguration config)
        {
            // Queue & Worker Registration
            services.AddSingleton<IMediaQueue, MediaQueue>();
            services.AddHostedService<MediaBackgroundWorker>();

            // Register Azure BlobServiceClient as lazy Singleton only if configured with valid credentials
            var azureConn = config.GetValue<string>("MediaSettings:AzureBlob:ConnectionString")
                ?? config.GetValue<string>("MediaSettings:Azure:ConnectionString");
            if (!string.IsNullOrWhiteSpace(azureConn) &&
                !azureConn.Contains("YOUR_ACCOUNT", StringComparison.OrdinalIgnoreCase))
            {
                services.AddSingleton(sp => new BlobServiceClient(azureConn));
            }

            // Register IAmazonS3 as lazy Singleton only if configured with valid credentials and URL
            var s3AccessKey = config.GetValue<string>("MediaSettings:S3:AccessKey");
            var s3SecretKey = config.GetValue<string>("MediaSettings:S3:SecretKey");
            var serviceUrl = config.GetValue<string>("MediaSettings:S3:ServiceURL");

            bool hasValidS3 = !string.IsNullOrWhiteSpace(s3AccessKey) &&
                              !string.IsNullOrWhiteSpace(s3SecretKey) &&
                              !s3AccessKey.Contains("YOUR_", StringComparison.OrdinalIgnoreCase) &&
                              (string.IsNullOrWhiteSpace(serviceUrl) ||
                               (Uri.TryCreate(serviceUrl, UriKind.Absolute, out var uri) &&
                                (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps) &&
                                !serviceUrl.Contains('<')));

            if (hasValidS3)
            {
                services.AddSingleton<IAmazonS3>(sp =>
                {
                    var s3Config = new AmazonS3Config();
                    if (!string.IsNullOrWhiteSpace(serviceUrl))
                    {
                        s3Config.ServiceURL = serviceUrl;
                    }
                    else
                    {
                        var region = config.GetValue<string>("MediaSettings:S3:Region", "us-east-1");
                        s3Config.RegionEndpoint = Amazon.RegionEndpoint.GetBySystemName(region);
                    }
                    return new AmazonS3Client(s3AccessKey, s3SecretKey, s3Config);
                });
            }

            // Storage Providers
            services.AddKeyedScoped<IStorageProvider, LocalStorageProvider>(StorageProviderNames.Local);
            services.AddKeyedScoped<IStorageProvider, AzureBlobStorageProvider>(StorageProviderNames.Azure);
            services.AddKeyedScoped<IStorageProvider, S3StorageProvider>(StorageProviderNames.S3);

            services.AddScoped<IStorageProviderResolver, StorageProviderResolver>();

            return services;
        }
    }
}