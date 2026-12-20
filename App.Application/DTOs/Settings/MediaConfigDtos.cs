namespace App.Application.DTOs.Settings;

public record MediaConfigDto(
    bool CompressImages,
    int ImageQuality,
    int ImageMaxWidth,
    int ImageMaxHeight,
    long MaxUploadSizeBytes,
    long StorageQuotaBytes
);

public record UpdateMediaConfigRequest(
    bool CompressImages,
    int ImageQuality,
    int ImageMaxWidth,
    int ImageMaxHeight,
    long MaxUploadSizeBytes,
    long StorageQuotaBytes
);
