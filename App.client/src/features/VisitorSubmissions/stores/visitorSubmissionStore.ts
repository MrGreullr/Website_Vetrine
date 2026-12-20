import { create } from 'zustand';
import { visitorSubmissionService } from '../services/visitorSubmissionService';
import type { 
    VisitorSubmission, 
    UpdateSubmissionStatusDto, 
    VisitorSubmissionFilters 
} from '../types/visitorSubmission';

interface VisitorSubmissionState {
    submissions: VisitorSubmission[];
    totalCount: number;
    isLoading: boolean;
    error: string | null;
    
    fetchSubmissions: (filters?: VisitorSubmissionFilters) => Promise<void>;
    updateSubmissionStatus: (id: string, dto: UpdateSubmissionStatusDto) => Promise<void>;
    deleteSubmission: (id: string) => Promise<void>;
}

export const useVisitorSubmissionStore = create<VisitorSubmissionState>((set) => ({
    submissions: [],
    totalCount: 0,
    isLoading: false,
    error: null,

    fetchSubmissions: async (filters?: VisitorSubmissionFilters) => {
        set({ isLoading: true, error: null });
        try {
            const data = await visitorSubmissionService.getAll(filters);
            
            // Clean, strongly-typed assignment
            set({ 
                submissions: data.items || [], 
                totalCount: data.totalCount || 0, 
                isLoading: false 
            });
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : 'Failed to fetch submissions';
            set({ error: errMsg, isLoading: false, submissions: [], totalCount: 0 });
            throw error; 
        }
    },

    updateSubmissionStatus: async (id: string, dto: UpdateSubmissionStatusDto) => {
        try {
            const updated = await visitorSubmissionService.updateStatus(id, dto);
            set((state) => ({
                submissions: (state.submissions || []).map((sub) => 
                    sub.id === id ? updated : sub
                )
            }));
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : 'Failed to update submission';
            set({ error: errMsg });
            throw error; 
        }
    },

    deleteSubmission: async (id: string) => {
        try {
            await visitorSubmissionService.delete(id);
            set((state) => ({
                submissions: (state.submissions || []).filter((sub) => sub.id !== id),
                totalCount: Math.max(0, state.totalCount - 1)
            }));
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : 'Failed to delete submission';
            set({ error: errMsg });
            throw error; 
        }
    }
}));