import apiClient from '@/api/axiosInterceptor';
import type {
    ArchivedItem,
    ArchiveCounts,
    ArchiveUsageDetails,
    GetArchivedItemsParams,
} from '@/types/archive.types';
import type { PagedResult } from '@/types/media.types';

export const ArchiveService = {
    async getCounts(): Promise<ArchiveCounts> {
        const response = await apiClient.get<ArchiveCounts>('/archive/counts');
        return response.data;
    },

    async getItems(params: GetArchivedItemsParams): Promise<PagedResult<ArchivedItem>> {
        const response = await apiClient.get<PagedResult<ArchivedItem>>('/archive', {
            params,
        });
        return response.data;
    },

    async getDependencies(entityType: string, id: string): Promise<ArchiveUsageDetails> {
        const response = await apiClient.get<ArchiveUsageDetails>(`/archive/${entityType}/${id}/dependencies`);
        return response.data;
    },

    async restoreItem(entityType: string, id: string): Promise<{ success: boolean; message: string }> {
        const response = await apiClient.post<{ success: boolean; message: string }>(
            `/archive/${entityType}/${id}/restore`
        );
        return response.data;
    },

    async permanentlyDeleteItem(
        entityType: string,
        id: string,
        autoDetach: boolean = true
    ): Promise<void> {
        await apiClient.delete(`/archive/${entityType}/${id}/permanent`, {
            params: { autoDetach },
        });
    },
};
