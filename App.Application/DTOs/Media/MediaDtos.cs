using System;
using System.Collections.Generic;

namespace App.Application.DTOs.Media;

public record ExternalLinkRequest(string Url, string ModuleContext = "General");

public record FileUrl(string Url, bool IsExpiring, DateTimeOffset? ExpiresAt);

public record GetMediaPagedRequest(
    int Page = 1,
    int PageSize = 24,
    string? ModuleContext = null,
    string? SearchTerm = null,
    string? FileType = null   // "image", "video", "pdf", "url"
);

public record CategoryStorageStat(
    long Count,
    long TotalSizeBytes
);

public record MediaStorageStatsDto(
    long VpsTotalDiskBytes,
    long VpsFreeDiskBytes,
    long VpsUsedDiskBytes,
    long TotalFiles,
    long TotalSizeBytes,
    long QuotaBytes,
    double QuotaUsagePercentage,
    string ActiveProvider,
    Dictionary<string, CategoryStorageStat> CategoryBreakdown
);
