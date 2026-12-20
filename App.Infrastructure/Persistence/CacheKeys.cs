namespace App.Infrastructure.Persistence
{
    /// <summary>
    /// Centralized registry for all in-memory cache keys used across the application.
    /// Every cache key must be defined here to ensure consistent naming and reliable invalidation.
    /// </summary>
    public static class CacheKeys
    {
        // ============================================================================
        // Auth & Security
        // ============================================================================

        /// <summary>
        /// Tracks whether a JWT token ID (jti) has been blacklisted (logged out).
        /// Pattern: blacklist_{jti}
        /// TTL: 5 minutes (or until token expiry, whichever is shorter).
        /// </summary>
        public static string JwtBlacklist(string jti) => $"auth:blacklist:{jti}";

        /// <summary>
        /// Tracks whether a user account is restricted (inactive, locked out, banned).
        /// Pattern: user_restricted_{userId}
        /// TTL: 5 minutes.
        /// </summary>
        public static string UserRestricted(string userId) => $"auth:restricted:{userId}";

        /// <summary>
        /// Stores the active security stamp for a user to immediately detect revoked sessions or credential rotation.
        /// TTL: 5 minutes (evicted immediately on auth invalidation).
        /// </summary>
        public static string UserSecurityStamp(string userId) => $"auth:security_stamp:{userId}";

        // ============================================================================
        // Permissions
        // ============================================================================

        /// <summary>
        /// Stores the flattened permission list for a specific user.
        /// Pattern: permissions:user:{userId}
        /// TTL: 5 minutes.
        /// </summary>
        public static string UserPermissions(string userId) => $"permissions:user:{userId}";

        // ============================================================================
        // Settings
        // ============================================================================

        /// <summary>
        /// Stores a system setting value by key.
        /// Pattern: settings:{key}
        /// TTL: 1 hour.
        /// </summary>
        public static string SystemSetting(string key) => $"settings:{key}";

        // ============================================================================
        // Media
        // ============================================================================

        /// <summary>
        /// Stores the currently active storage provider name.
        /// TTL: 1 hour.
        /// </summary>
        public static string ActiveStorageProvider => "media:active_provider";

        // ============================================================================
        // Prefixes (for bulk invalidation)
        // ============================================================================

        /// <summary>
        /// Prefix for all auth-related cache entries.
        /// </summary>
        public const string AuthPrefix = "auth:";

        /// <summary>
        /// Prefix for all permission-related cache entries.
        /// </summary>
        public const string PermissionsPrefix = "permissions:";

        /// <summary>
        /// Prefix for all settings-related cache entries.
        /// </summary>
        public const string SettingsPrefix = "settings:";

        /// <summary>
        /// Prefix for all media-related cache entries.
        /// </summary>
        public const string MediaPrefix = "media:";
    }
}
