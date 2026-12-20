using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.DTOs.Media
{
    public record MediaProcessingJob(
    Guid AssetId,
    string TemporaryFilePath,
    string OriginalFileName,
    string ContentType,
    string ModuleContext
);
}
