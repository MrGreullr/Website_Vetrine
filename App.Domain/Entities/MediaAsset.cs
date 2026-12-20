using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using App.Domain.Auditing;

namespace App.Domain.Entities
{

    public enum MediaProcessingStatus
    {
        Processing = 0,
        Ready = 1,
        Failed = 2
    }

    [Auditable(DisplayName = "Media Asset", Category = AuditCategory.DataChange)]
    public class MediaAsset: BaseEntity
    {
        /// <summary>
        /// The original name of the file uploaded by the user.
        /// </summary>
        public string OriginalFileName { get; set; } = string.Empty;

        /// <summary>
        /// The secure, system-generated file name (usually a GUID + extension) used on the storage provider.
        /// </summary>
        public string SystemFileName { get; set; } = string.Empty;

        /// <summary>
        /// The relative path, database key, or external URL used to retrieve the file from the active storage provider.
        /// </summary>
        public string Path { get; set; } = string.Empty;

        /// <summary>
        /// The file extension (e.g., .webp, .pdf).
        /// </summary>
        public string Extension { get; set; } = string.Empty;

        /// <summary>
        /// The MIME type of the file (e.g., image/jpeg).
        /// </summary>
        public string ContentType { get; set; } = string.Empty;

        /// <summary>
        /// The size of the file in bytes. External files will have a size of 0.
        /// </summary>
        public long SizeBytes { get; set; }

        /// <summary>
        /// Indicates whether the path is a physical file managed by the system, or an external URL/Stream.
        /// </summary>
        public bool IsExternal { get; set; }

        /// <summary>
        /// The business boundary or feature that owns this file (e.g., "HR/Profiles", "RealEstate/Images").
        /// </summary>
        public string ModuleContext { get; set; } = "General";

        // Defaults to Local to protect existing legacy database records.
        public string ProviderName { get; set; } = "Local";
        [Timestamp]
        [NotAuditable]
        public byte[] RowVersion { get; set; } = Array.Empty<byte>();

        /// <summary>
        /// These are update to improve the user experience when uploading files. The system will process the file in the background and update this status accordingly.
        /// </summary>
        public MediaProcessingStatus Status { get; set; } = MediaProcessingStatus.Processing;
        public string? ProcessingError { get; set; }
    }
}
