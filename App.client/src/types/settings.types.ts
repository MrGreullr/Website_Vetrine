export type StorageProvider = 'Local' | 'Azure' | 'S3';

export interface StorageProviderConfig {
    providerName: StorageProvider;
    // Azure fields
    azureConnectionString?: string;
    azureContainerName?: string;
    // S3 fields
    s3AccessKey?: string;
    s3SecretKey?: string;
    s3BucketName?: string;
    s3Region?: string;
    s3ServiceUrl?: string;
}

export type UpdateMediaProviderRequest = StorageProviderConfig;

export interface MediaProviderInfoResponse {
    value: StorageProvider;
    activeProvider: StorageProvider;
    // Local
    localConfigured: boolean;
    localMessage: string;
    // Azure
    azureConfigured: boolean;
    azureConnectionString?: string;
    azureContainerName?: string;
    azureMessage: string;
    // S3
    s3Configured: boolean;
    s3AccessKey?: string;
    s3SecretKey?: string;
    s3BucketName?: string;
    s3Region?: string;
    s3ServiceUrl?: string;
    s3Message: string;
}

export type TestMediaProviderRequest = StorageProviderConfig;

export interface TestMediaProviderResponse {
    success: boolean;
    provider: string;
    message: string;
}


