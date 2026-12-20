using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;


namespace App.Application.Interfaces.Settings
{
    public interface ISystemSettingsService
    {
        /// <summary>
        /// Retrieves a setting value by its key. Uses memory caching for high performance.
        /// </summary>
        Task<string?> GetValueAsync(string key);

        /// <summary>
        /// Updates an existing setting or creates it if it does not exist, and clears the cache.
        /// </summary>
        Task UpdateSettingAsync(string key, string value, string? description = null);

        /// <summary>
        /// Retrieves all system settings as a key-value dictionary. Uses memory caching.
        /// </summary>
        Task<Dictionary<string, string>> GetAllSettingsAsync();

        /// <summary>
        /// Updates or creates multiple settings atomically and invalidates the cache.
        /// </summary>
        Task UpdateSettingsAsync(Dictionary<string, string> settings);
    }
}
