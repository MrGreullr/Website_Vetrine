using App.Application.DTOs.Media;
using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.Interfaces.Media.Providers
{
    /// <summary>
    /// Defines the contract for cloud-agnostic physical file storage.
    /// </summary>
    public interface IStorageProvider
    {
        /// <summary>
        /// Saves a stream to the storage provider.
        /// </summary>
        /// <returns>The provider-specific path or key used to retrieve the file.</returns>
        Task<string> SaveFileAsync(Stream fileStream, string fileName, string moduleContext);

        /// <summary>
        /// Deletes a file from the storage provider.
        /// </summary>
        Task<bool> DeleteFileAsync(string filePath);

        /// <summary>
        /// Retrieves a file stream for download or media streaming.
        /// </summary>
        Task<Stream?> GetFileStreamAsync(string filePath);

        /// <summary>
        /// Generates a direct URL to the file. 
        /// For local storage, this is a relative URL. For cloud providers, this should be a Pre-signed URL or SAS Token.
        /// </summary>
        Task<FileUrl> GetFileUrlAsync(string filePath);
    }
}
