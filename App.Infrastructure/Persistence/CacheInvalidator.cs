using App.Application.Interfaces.Caching;
using Microsoft.Extensions.Caching.Memory;
using System.Collections.Concurrent;

namespace App.Infrastructure.Persistence
{
    /// <summary>
    /// Implementation of <see cref="ICacheInvalidator"/> backed by <see cref="IMemoryCache"/>.
    /// 
    /// Tracks cache keys in a concurrent registry to enable prefix-based bulk eviction,
    /// which IMemoryCache does not natively support.
    /// </summary>
    public class CacheInvalidator : ICacheInvalidator
    {
        private readonly IMemoryCache _cache;
        private readonly ConcurrentDictionary<string, byte> _keyRegistry = new();

        public CacheInvalidator(IMemoryCache cache)
        {
            _cache = cache;
        }

        public void Remove(string key)
        {
            _cache.Remove(key);
            _keyRegistry.TryRemove(key, out _);
        }

        public void RemoveByPrefix(string prefix)
        {
            CleanupRegistry();
            var keysToRemove = _keyRegistry.Keys.Where(k => k.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)).ToList();
            foreach (var key in keysToRemove)
            {
                _cache.Remove(key);
                _keyRegistry.TryRemove(key, out _);
            }
        }

        /// <summary>
        /// Removes stale keys from the registry that have already expired from the cache.
        /// Call this periodically to prevent unbounded memory growth.
        /// </summary>
        private void CleanupRegistry()
        {
            foreach (var key in _keyRegistry.Keys.ToList())
            {
                if (!_cache.TryGetValue(key, out _))
                {
                    _keyRegistry.TryRemove(key, out _);
                }
            }
        }

        public void InvalidateUserPermissions(string userId)
        {
            Remove(CacheKeys.UserPermissions(userId));
        }

        public void InvalidateAllPermissions()
        {
            RemoveByPrefix(CacheKeys.PermissionsPrefix);
        }

        public void InvalidateUserAuth(string userId)
        {
            Remove(CacheKeys.UserRestricted(userId));
            Remove(CacheKeys.UserSecurityStamp(userId));
            Remove(CacheKeys.UserPermissions(userId));
        }

        public void InvalidateSetting(string key)
        {
            Remove(CacheKeys.SystemSetting(key));
        }

        /// <summary>
        /// Registers a key in the tracking registry. Call this from cache-writing code
        /// to ensure prefix-based eviction works correctly.
        /// </summary>
        public void TrackKey(string key)
        {
            _keyRegistry.TryAdd(key, 0);
        }

        /// <summary>
        /// Unregisters a key from the tracking registry.
        /// </summary>
        public void UntrackKey(string key)
        {
            _keyRegistry.TryRemove(key, out _);
        }
    }
}