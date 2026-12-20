// stores/dialog.store.ts
import { create } from 'zustand';

interface DialogState {
    isContactOpen: boolean;
    isApplicationOpen: boolean;
    defaultBuilding: string | undefined;
    openContact: (building?: string) => void;
    closeContact: () => void;
    openApplication: () => void;
    closeApplication: () => void;
}

export const useDialogStore = create<DialogState>((set) => ({
    isContactOpen: false,
    isApplicationOpen: false,
    defaultBuilding: undefined,
    
    openContact: (building) => set({ isContactOpen: true, defaultBuilding: building }),
    closeContact: () => set({ isContactOpen: false, defaultBuilding: undefined }),
    
    openApplication: () => set({ isApplicationOpen: true }),
    closeApplication: () => set({ isApplicationOpen: false }),
}));