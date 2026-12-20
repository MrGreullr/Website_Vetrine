import { create } from 'zustand';
import { notificationsApi } from '../api/notificationsApi';
import type { Notification } from '../types/Notification.type';

interface NotificationState {
    notifications: Notification[];
    unreadCount: number;
    isLoading: boolean;
    setNotifications: (notifications: Notification[]) => void;
    addNotification: (notification: Notification) => void;
    markAsRead: (id: string) => Promise<void>;
    markAsUnread: (id: string) => Promise<void>;
    deleteNotification: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    fetchAll: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
    notifications: [],
    unreadCount: 0,
    isLoading: true,

    setNotifications: (newNotifications) => {
        const unique = Array.from(new Map(newNotifications.map(n => [n.id, n])).values());
        const capped = unique.slice(0, 100);
        set({
            notifications: capped,
            unreadCount: capped.filter(n => !n.readAt).length
        });
    },

    addNotification: (notification) => set((state) => {
        if (state.notifications.some(n => n.id === notification.id)) return state;
        const updated = [notification, ...state.notifications].slice(0, 100);
        return {
            notifications: updated,
            unreadCount: updated.filter(n => !n.readAt).length
        };
    }),

    markAsRead: async (id) => {
        set((state) => {
            const updated = state.notifications.map(n =>
                n.id === id && !n.readAt ? { ...n, readAt: new Date().toISOString() } : n
            );
            return { notifications: updated, unreadCount: updated.filter(n => !n.readAt).length };
        });

        try {
            await notificationsApi.markAsRead(id);
        } catch {
            set((state) => {
                const reverted = state.notifications.map(n => n.id === id ? { ...n, readAt: null } : n);
                return { notifications: reverted, unreadCount: reverted.filter(n => !n.readAt).length };
            });
        }
    },

    markAsUnread: async (id) => {
        set((state) => {
            const updated = state.notifications.map(n =>
                n.id === id ? { ...n, readAt: null } : n
            );
            return { notifications: updated, unreadCount: updated.filter(n => !n.readAt).length };
        });

        try {
            await notificationsApi.markAsUnread(id);
        } catch {
            get().fetchAll();
        }
    },

    deleteNotification: async (id) => {
        const previousNotifications = get().notifications;
        set((state) => {
            const updated = state.notifications.filter(n => n.id !== id);
            return { notifications: updated, unreadCount: updated.filter(n => !n.readAt).length };
        });

        try {
            await notificationsApi.deleteNotification(id);
        } catch {
            get().setNotifications(previousNotifications);
        }
    },

    markAllAsRead: async () => {
        set((state) => {
            const updated = state.notifications.map(n => ({ ...n, readAt: n.readAt || new Date().toISOString() }));
            return { notifications: updated, unreadCount: 0 };
        });

        try {
            await notificationsApi.markAllAsRead();
        } catch {
            get().fetchAll();
        }
    },

    fetchAll: async () => {
        set({ isLoading: true });
        try {
            const data = await notificationsApi.getAll();
            get().setNotifications(data);
        } catch {
            // Silently handle or log
        } finally {
            set({ isLoading: false });
        }
    }
}));