import type { 
    VisitorSubmission, 
    CreateVisitorSubmissionDto, 
    UpdateSubmissionStatusDto,
    VisitorSubmissionFilters,
    MediaAssetSummary
} from '../types/visitorSubmission';
import type { PagedResult } from '../types/visitorSubmission';
import apiClient from '@/api/axiosInterceptor'; 

export const visitorSubmissionService = {
    create: async (dto: CreateVisitorSubmissionDto): Promise<VisitorSubmission> => {
        const response = await apiClient.post('/submissions', dto);
        return response.data;
    },

    getAll: async (params?: VisitorSubmissionFilters): Promise<PagedResult<VisitorSubmission>> => {
        const response = await apiClient.get('/submissions', { params });
        // Normalize response in case backend is still transitioning
        if (Array.isArray(response.data)) {
            return {
                items: response.data,
                totalCount: response.data.length,
                page: 1,
                pageSize: response.data.length,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false
            };
        }
        return response.data;
    },

    getById: async (id: string): Promise<VisitorSubmission> => {
        const response = await apiClient.get(`/submissions/${id}`);
        return response.data;
    },

    updateStatus: async (id: string, dto: UpdateSubmissionStatusDto): Promise<VisitorSubmission> => {
        const response = await apiClient.patch(`/submissions/${id}/status`, dto);
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await apiClient.delete(`/submissions/${id}`);
    },

    uploadMedia: async (file: File): Promise<MediaAssetSummary> => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await apiClient.post('/submissions/media/upload', formData);
        
        return response.data;
    },

    deleteMedia: async (mediaId: string): Promise<void> => {
        await apiClient.delete(`/submissions/media/${mediaId}`);
    },

    downloadMedia: async (mediaId: string): Promise<{ data: Blob; contentType: string }> => {
        const response = await apiClient.get(`/media/${mediaId}/stream`, {
            responseType: 'blob'
        });

        const rawContentType = response.headers['content-type'];
        const contentType = typeof rawContentType === 'string' ? rawContentType : 'application/octet-stream';

        return {
            data: response.data,
            contentType
        };
    }
};