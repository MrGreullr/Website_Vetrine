import apiClient from '@/api/axiosInterceptor';
import type { Notification } from '@/features/notifications/types/Notification.type';

export const notificationsApi = {
    /** Full inbox: read and unread notifications, most recent first. */
    getAll: async (): Promise<Notification[]> => {
        const response = await apiClient.get<Notification[]>('/notifications');
        return response.data;
    },

    getUnread: async (): Promise<Notification[]> => {
        const response = await apiClient.get<Notification[]>('/notifications/unread');
        return response.data;
    },

    markAsRead: async (id: string): Promise<void> => {
        await apiClient.patch(`/notifications/${id}/read`);
    },

    markAsUnread: async (id: string): Promise<void> => {
        await apiClient.patch(`/notifications/${id}/unread`);
    },

    markAllAsRead: async (): Promise<void> => {
        await apiClient.patch('/notifications/read-all');
    },

    deleteNotification: async (id: string): Promise<void> => {
        await apiClient.delete(`/notifications/${id}`);
    }
};