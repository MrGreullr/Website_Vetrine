import apiClient from '@/api/axiosInterceptor';
import type { StorageProvider, UpdateMediaProviderRequest, TestMediaProviderRequest, TestMediaProviderResponse, MediaProviderInfoResponse } from '@/types/settings.types';

export const SettingsService = {
    // Fetch detailed media provider configuration and status
    getMediaProviderInfo: async (): Promise<MediaProviderInfoResponse> => {
        const response = await apiClient.get<Record<string, string>>('/settings/media-provider');
        const data = response.data;
        const val = (data.value === 'Azure' || data.value === 'S3') ? data.value : 'Local';
        const active = (data.activeProvider === 'Azure' || data.activeProvider === 'S3') ? data.activeProvider : 'Local';

        return {
            value: val,
            activeProvider: active,
            localConfigured: data.localConfigured !== 'false',
            localMessage: data.localMessage || 'Stockage sur disque local du serveur web',
            azureConfigured: data.azureConfigured === 'true',
            azureConnectionString: data.azureConnectionString || '',
            azureContainerName: data.azureContainerName || 'app-uploads',
            azureMessage: data.azureMessage || 'Identifiants Azure non renseignés',
            s3Configured: data.s3Configured === 'true',
            s3AccessKey: data.s3AccessKey || '',
            s3SecretKey: data.s3SecretKey || '',
            s3BucketName: data.s3BucketName || 'app-uploads',
            s3Region: data.s3Region || 'us-east-1',
            s3ServiceUrl: data.s3ServiceUrl || '',
            s3Message: data.s3Message || 'Identifiants S3 non renseignés'
        };
    },

    // Simple value fetch
    getActiveMediaProvider: async (): Promise<StorageProvider> => {
        const info = await SettingsService.getMediaProviderInfo();
        return info.value;
    },

    updateMediaProvider: async (config: UpdateMediaProviderRequest): Promise<void> => {
        await apiClient.put('/settings/media-provider', config);
    },

    testMediaProvider: async (config: TestMediaProviderRequest): Promise<TestMediaProviderResponse> => {
        const response = await apiClient.post<TestMediaProviderResponse>('/settings/media-provider/test', config);
        return response.data;
    }
};

