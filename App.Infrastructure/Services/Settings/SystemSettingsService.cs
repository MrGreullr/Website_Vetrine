using App.Application.Interfaces.Caching;
using App.Application.Interfaces.Settings;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace App.Infrastructure.Services.Settings
{
    public class SystemSettingsService : ISystemSettingsService
    {
        private readonly ApplicationDbContext _context;
        private readonly IMemoryCache _cache;
        private readonly ICacheInvalidator _cacheInvalidator;
        private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(1);

        public SystemSettingsService(ApplicationDbContext context, IMemoryCache cache, ICacheInvalidator cacheInvalidator)
        {
            _context = context;
            _cache = cache;
            _cacheInvalidator = cacheInvalidator;
        }

        public async Task<string?> GetValueAsync(string key)
        {
            var cacheKey = CacheKeys.SystemSetting(key);

            if (_cache.TryGetValue(cacheKey, out string? cachedValue))
            {
                return cachedValue;
            }

            var setting = await _context.Set<SystemSetting>()
                .FirstOrDefaultAsync(s => s.Key == key);

            var dbValue = setting?.Value;

            _cache.Set(cacheKey, dbValue, CacheDuration);
            _cacheInvalidator.TrackKey(cacheKey);

            return dbValue;
        }

        public async Task UpdateSettingAsync(string key, string value, string? description = null)
        {
            var setting = await _context.Set<SystemSetting>()
                .FirstOrDefaultAsync(s => s.Key == key);

            if (setting == null)
            {
                setting = new SystemSetting
                {
                    Key = key,
                    Value = value,
                    Description = description
                };
                _context.Set<SystemSetting>().Add(setting);
            }
            else
            {
                setting.Value = value;
                if (description != null)
                {
                    setting.Description = description;
                }
            }

            await _context.SaveChangesAsync();

            var cacheKey = CacheKeys.SystemSetting(key);
            _cache.Remove(cacheKey);
            _cacheInvalidator.UntrackKey(cacheKey);

            var allCacheKey = CacheKeys.SystemSetting("__all__");
            _cache.Remove(allCacheKey);
        }

        public async Task<Dictionary<string, string>> GetAllSettingsAsync()
        {
            var cacheKey = CacheKeys.SystemSetting("__all__");

            if (_cache.TryGetValue(cacheKey, out Dictionary<string, string>? cachedDict) && cachedDict != null)
            {
                return cachedDict;
            }

            var settings = await _context.Set<SystemSetting>()
                .AsNoTracking()
                .ToDictionaryAsync(s => s.Key, s => s.Value ?? string.Empty);

            _cache.Set(cacheKey, settings, CacheDuration);
            _cacheInvalidator.TrackKey(cacheKey);

            return settings;
        }

        public async Task UpdateSettingsAsync(Dictionary<string, string> settings)
        {
            if (settings == null || settings.Count == 0) return;

            var keys = settings.Keys.ToList();
            var existingSettings = await _context.Set<SystemSetting>()
                .Where(s => keys.Contains(s.Key))
                .ToListAsync();

            var existingDict = existingSettings.ToDictionary(s => s.Key);

            foreach (var kvp in settings)
            {
                if (existingDict.TryGetValue(kvp.Key, out var existing))
                {
                    existing.Value = kvp.Value;
                }
                else
                {
                    _context.Set<SystemSetting>().Add(new SystemSetting
                    {
                        Key = kvp.Key,
                        Value = kvp.Value
                    });
                }

                var indCacheKey = CacheKeys.SystemSetting(kvp.Key);
                _cache.Remove(indCacheKey);
                _cacheInvalidator.UntrackKey(indCacheKey);
            }

            await _context.SaveChangesAsync();

            var allCacheKey = CacheKeys.SystemSetting("__all__");
            _cache.Remove(allCacheKey);
        }
    }
}