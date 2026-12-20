import apiClient from '@/api/axiosInterceptor';
import type { 
    MediaAsset, 
    GetPagedMediaParams, 
    PagedResult, 
    MediaUsage,
    MediaStorageStats,
    MediaConfig 
} from '@/types/media.types';

export const MediaService = {
    // Workaround: Since the backend only has a paged GET endpoint mapped to "/", 
    // we request a large page to simulate a "getAll" for the media library.
    async getAll(): Promise<MediaAsset[]> {
        const response = await apiClient.get<PagedResult<MediaAsset>>('/media', {
            params: { page: 1, pageSize: 1000 }
        });
        return response.data.items;
    },

    async getPaged(params: GetPagedMediaParams): Promise<PagedResult<MediaAsset>> {
        const response = await apiClient.get<PagedResult<MediaAsset>>('/media', { params });
        return response.data;
    },

    async uploadSingle(file: File, moduleContext?: string): Promise<MediaAsset> {
        const formData = new FormData();
        formData.append('file', file);

        const response = await apiClient.post<MediaAsset>('/media/upload', formData, {
            params: moduleContext ? { moduleContext } : undefined,
            headers: {
                // Setting this to undefined stops the global interceptor from applying 'application/json'
                // and allows the browser to natively attach 'multipart/form-data; boundary=---WebKitForm...'
                'Content-Type': undefined
            }
        });
        return response.data;
    },

    async getMediaById(id: string): Promise<MediaAsset> {
        const response = await apiClient.get<MediaAsset>(`/media/${id}`);
        return response.data;
    },

    async addExternalLink(url: string, moduleContext?: string): Promise<MediaAsset> {
        const response = await apiClient.post<MediaAsset>('/media/external', {
            url,
            moduleContext,
        });
        return response.data;
    },

    async checkUsage(id: string): Promise<MediaUsage> {
        const response = await apiClient.get<MediaUsage>(`/media/${id}/usage`);
        return response.data;
    },

    async getArchived(params?: Partial<GetPagedMediaParams>): Promise<PagedResult<MediaAsset>> {
        const response = await apiClient.get<PagedResult<MediaAsset>>('/media/archive', {
            params: { page: 1, pageSize: 100, ...params }
        });
        return response.data;
    },

    async restoreMedia(id: string): Promise<MediaAsset> {
        const response = await apiClient.post<MediaAsset>(`/media/${id}/restore`);
        return response.data;
    },

    async permanentDeleteMedia(id: string, autoDetach: boolean = true): Promise<void> {
        await apiClient.delete(`/media/${id}/permanent`, {
            params: { autoDetach }
        });
    },

    async deleteMedia(id: string, force = false): Promise<void> {
        await apiClient.delete(`/media/${id}`, {
            params: force ? { force: true } : undefined
        });
    },

    async getStorageStats(): Promise<MediaStorageStats> {
        const response = await apiClient.get<MediaStorageStats>('/media/storage-stats');
        return response.data;
    },

    async getMediaConfig(): Promise<MediaConfig> {
        const response = await apiClient.get<MediaConfig>('/settings/media-config');
        return response.data;
    },

    async updateMediaConfig(config: MediaConfig): Promise<void> {
        await apiClient.put('/settings/media-config', config);
    }
};
