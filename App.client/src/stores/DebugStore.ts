import { create } from 'zustand';

export interface DebugLog {
    id: string;
    timestamp: string;
    type: 'success' | 'error' | 'signalr' | 'system';
    method?: string;
    url?: string;
    status?: number;
    message: string;
    data?: unknown; // Changed from unknown to any to prevent JSX render conflicts
}

interface DebugState {
    logs: DebugLog[];
    isOpen: boolean;
    toggleOpen: () => void;
    addLog: (log: Omit<DebugLog, 'id' | 'timestamp' | 'message'> & { message?: string }) => void;
    clearLogs: () => void;
}

export const useDebugStore = create<DebugState>((set) => ({
    logs: [],
    isOpen: false,
    toggleOpen: () => set((s) => ({ isOpen: !s.isOpen })),

    addLog: (log) => {
        const newEntry: DebugLog = {
            id: Math.random().toString(36).substring(2, 9),
            timestamp: new Date().toLocaleTimeString(),
            message: log.message || `${log.method || 'EVENT'} ${log.url || ''}`.trim(),
            ...log,
        };
        set((state) => ({ logs: [newEntry, ...state.logs.slice(0, 49)] })); // Keep last 50
    },

    clearLogs: () => set({ logs: [] }),
}));