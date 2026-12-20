using Microsoft.AspNetCore.Hosting;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media.Providers;
using System;
using System.Collections.Generic;
using System.IO;
using System.Security;
using System.Threading.Tasks;

namespace App.Infrastructure.Services.Media.Providers
{
    public class LocalStorageProvider : IStorageProvider
    {
        private readonly IWebHostEnvironment _env;
        private const string UploadRoot = "uploads";

        public LocalStorageProvider(IWebHostEnvironment env)
        {
            _env = env;
        }

        public async Task<string> SaveFileAsync(Stream fileStream, string fileName, string moduleContext)
        {
            // STRICT SANITIZATION: Allow only alphanumeric, dash, and underscore.
            var safeContext = string.IsNullOrWhiteSpace(moduleContext)
                ? "General"
                : System.Text.RegularExpressions.Regex.Replace(moduleContext, @"[^a-zA-Z0-9_-]", "");

            if (string.IsNullOrEmpty(safeContext)) safeContext = "General";

            var relativeDir = Path.Combine(UploadRoot, safeContext);
            var physicalDir = Path.Combine(_env.WebRootPath ?? _env.ContentRootPath, relativeDir);

            Directory.CreateDirectory(physicalDir);

            var newFileName = $"{Guid.NewGuid()}{Path.GetExtension(fileName).ToLowerInvariant()}";
            var physicalPath = Path.Combine(physicalDir, newFileName);

            using var destStream = new FileStream(physicalPath, FileMode.Create, FileAccess.Write, FileShare.None, 4096, true);
            await fileStream.CopyToAsync(destStream);

            return Path.Combine(relativeDir, newFileName).Replace("\\", "/");
        }

        public async Task<bool> DeleteFileAsync(string filePath)
        {
            var basePath = Path.GetFullPath(_env.WebRootPath ?? _env.ContentRootPath);
            var physicalPath = Path.GetFullPath(Path.Combine(basePath, filePath));

            // Security check against directory traversal
            if (!physicalPath.StartsWith(basePath + Path.DirectorySeparatorChar))
                throw new SecurityException("Invalid file path.");

            // Graceful exit if the file is already gone, ensuring DB cleanup can proceed
            if (!File.Exists(physicalPath))
            {
                return true;
            }

            // Retry loop for transient IOException locks.
            int maxRetries = 3;
            for (int i = 0; i < maxRetries; i++)
            {
                try
                {
                    File.Delete(physicalPath);
                    return true;
                }
                catch (DirectoryNotFoundException)
                {
                    // More specific derived exception must come FIRST
                    return true;
                }
                catch (IOException)
                {
                    // Base exception comes SECOND
                    if (i == maxRetries - 1)
                        throw; // Escalate if permanently locked

                    await Task.Delay(500); // Brief pause before retrying
                }
            }

            return false;
        }

        public Task<Stream?> GetFileStreamAsync(string filePath)
        {
            var basePath = Path.GetFullPath(_env.WebRootPath ?? _env.ContentRootPath);
            var physicalPath = Path.GetFullPath(Path.Combine(basePath, filePath));

            if (!physicalPath.StartsWith(basePath + Path.DirectorySeparatorChar))
                throw new SecurityException("Invalid file path.");

            if (!File.Exists(physicalPath))
            {
                return Task.FromResult<Stream?>(null);
            }

            Stream stream = new FileStream(physicalPath, FileMode.Open, FileAccess.Read, FileShare.Read, 64 * 1024, FileOptions.Asynchronous | FileOptions.SequentialScan);
            return Task.FromResult<Stream?>(stream);
        }

        public Task<FileUrl> GetFileUrlAsync(string filePath)
        {
            var url = $"/{filePath.TrimStart('/')}";
            return Task.FromResult(new FileUrl(url, false, null));
        }
    }
}