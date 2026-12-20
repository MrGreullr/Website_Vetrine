namespace App.Application.Interfaces.Caching
{
    /// <summary>
    /// Service for targeted cache invalidation across the application.
    /// Replaces nuclear options like MemoryCache.Compact(1.0) with precise eviction.
    /// </summary>
    public interface ICacheInvalidator
    {
        /// <summary>
        /// Removes a single cache entry by its exact key.
        /// </summary>
        void Remove(string key);

        /// <summary>
        /// Removes all cache entries whose keys start with the given prefix.
        /// Use for bulk invalidation of a feature domain (e.g., all permission caches).
        /// </summary>
        void RemoveByPrefix(string prefix);

        /// <summary>
        /// Invalidates all cached permission data for a specific user.
        /// Call this when a user's roles or permissions change.
        /// </summary>
        void InvalidateUserPermissions(string userId);

        /// <summary>
        /// Invalidates all cached permission data for ALL users.
        /// Call this when global permission definitions change (e.g., role permissions updated).
        /// </summary>
        void InvalidateAllPermissions();

        /// <summary>
        /// Invalidates all auth-related caches for a specific user.
        /// Call this on logout, ban, or status change.
        /// </summary>
        void InvalidateUserAuth(string userId);

        /// <summary>
        /// Invalidates a system setting cache entry.
        /// </summary>
        void InvalidateSetting(string key);
        void TrackKey(string key);
        void UntrackKey(string key);
    }
}
