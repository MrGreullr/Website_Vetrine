using App.Application.Interfaces.Media.Providers;
using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;

namespace App.Application.Interfaces.Media
{
    public interface IStorageProviderResolver
    {
        /// <summary>
        /// Resolves the currently active IStorageProvider based on DB settings or appsettings.json.
        /// </summary>
        Task<IStorageProvider> GetActiveProviderAsync();

        // Expose the name for stateful tracking
        Task<string> GetActiveProviderNameAsync();

        /// <summary>
        /// Resolves a specific provider by name (useful for administrative migration tools).
        /// </summary>
        IStorageProvider GetProvider(string? providerName);
    }
}
