using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Settings;
using App.Domain.Entities;
using App.Infrastructure.Services.Media.Providers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;

namespace App.Application.Interfaces.Media
{
    public class StorageProviderResolver : IStorageProviderResolver
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly IConfiguration _configuration;
        private readonly ISystemSettingsService _settingsService;

        public StorageProviderResolver(
            IServiceProvider serviceProvider,
            IConfiguration configuration,
            ISystemSettingsService settingsService)
        {
            _serviceProvider = serviceProvider;
            _configuration = configuration;
            _settingsService = settingsService;
        }

        public async Task<IStorageProvider> GetActiveProviderAsync()
        {
            // 1. Check DB for the global setting
            string? activeProviderName = await _settingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider);
            // 2. Fallback to appsettings.json if DB setting isn't configured or is empty
            if (string.IsNullOrWhiteSpace(activeProviderName))
            {
                activeProviderName = _configuration.GetValue<string>("MediaSettings:ActiveProvider", StorageProviderNames.Local);
            }

            return GetProvider(activeProviderName);
        }

        public IStorageProvider GetProvider(string? providerName)
        {
            if (string.IsNullOrWhiteSpace(providerName))
            {
                return _serviceProvider.GetRequiredKeyedService<IStorageProvider>(StorageProviderNames.Local);
            }

            return providerName.ToLowerInvariant() switch
            {
                "azure" or "azureblob" => _serviceProvider.GetRequiredKeyedService<IStorageProvider>(StorageProviderNames.Azure),
                "s3" or "r2" or "cloudflare" => _serviceProvider.GetRequiredKeyedService<IStorageProvider>(StorageProviderNames.S3),
                _ => _serviceProvider.GetRequiredKeyedService<IStorageProvider>(StorageProviderNames.Local)
            };
        }

        public async Task<string> GetActiveProviderNameAsync()
        {
            string? activeProviderName = await _settingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider);

            if (string.IsNullOrWhiteSpace(activeProviderName))
            {
                activeProviderName = _configuration.GetValue<string>("MediaSettings:ActiveProvider", StorageProviderNames.Local);
            }

            return activeProviderName!;
        }
    }
}
