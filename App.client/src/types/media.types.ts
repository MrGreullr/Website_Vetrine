export interface PagedResult<T> {
    items: T[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface GetPagedMediaParams {
    page: number;
    pageSize: number;
    moduleContext?: string;
    searchTerm?: string;
    fileType?: string;
    status?: MediaProcessingStatus;
}

// FIX: Tightened to strictly string values based on the API's JsonStringEnumConverter
export type MediaProcessingStatus = 'Processing' | 'Ready' | 'Failed';

export interface MediaAsset {
    id: string;
    originalFileName: string;
    systemFileName: string;
    path: string;
    extension: string;
    contentType: string;
    sizeBytes: number;
    isExternal: boolean;
    moduleContext: string;
    isActive: boolean;
    providerName: string;
    createdAt: string;
    status: MediaProcessingStatus;
    processingError?: string;
}

export interface MediaUsage {
    isInUse: boolean;
    usages: string[];
}

export interface CategoryStorageStat {
    count: number;
    totalSizeBytes: number;
}

export interface MediaStorageStats {
    vpsTotalDiskBytes: number;
    vpsFreeDiskBytes: number;
    vpsUsedDiskBytes: number;
    totalFiles: number;
    totalSizeBytes: number;
    quotaBytes: number;
    quotaUsagePercentage: number;
    activeProvider: string;
    categoryBreakdown: Record<string, CategoryStorageStat>;
}

export interface MediaConfig {
    compressImages: boolean;
    imageQuality: number;
    imageMaxWidth: number;
    imageMaxHeight: number;
    maxUploadSizeBytes: number;
    storageQuotaBytes: number;
}
