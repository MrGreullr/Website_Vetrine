import { create } from 'zustand';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import { extractApiErrorMessage } from '@/utils/errorUtils';
import type {
    CatalogItemSummaryDto,
    CatalogItemDisplayDto,
    CreateCatalogItemDto,
    UpdateCatalogItemDto,
    CatalogPagedRequest
} from '@/features/catalog/types/catalog.type';

interface CatalogState {
    items: CatalogItemSummaryDto[];
    selectedProject: CatalogItemDisplayDto | null;
    editingProject: CatalogItemSummaryDto | null;
    editingProjectDetails: CatalogItemDisplayDto | null;
    isModalOpen: boolean;
    isDetailsLoading: boolean;
    isLoading: boolean;
    error: string | null;

    // Pagination
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    searchTerm: string;

    // Actions
    fetchItems: (params?: CatalogPagedRequest) => Promise<void>;
    fetchAdminById: (id: string) => Promise<CatalogItemDisplayDto | null>;
    createProject: (data: CreateCatalogItemDto) => Promise<CatalogItemDisplayDto>;
    updateProject: (data: UpdateCatalogItemDto) => Promise<CatalogItemDisplayDto>;
    deleteProject: (id: string) => Promise<void>;

    // Modal State Actions
    openModal: (project?: CatalogItemSummaryDto | null) => Promise<void>;
    closeModal: () => void;

    // Helpers
    setSelectedProject: (project: CatalogItemDisplayDto | null) => void;
    setPage: (page: number) => void;
    setSearchTerm: (term: string) => void;
}

export const useCatalogStore = create<CatalogState>((set, get) => ({
    items: [],
    selectedProject: null,
    editingProject: null,
    editingProjectDetails: null,
    isModalOpen: false,
    isDetailsLoading: false,
    isLoading: false,
    error: null,

    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
    searchTerm: '',

    fetchItems: async (params) => {
        set({ isLoading: true, error: null });
        try {
            const { page, pageSize, searchTerm } = get();
            const data = await CatalogService.getAll({
                page,
                pageSize,
                searchTerm: searchTerm || undefined,
                ...params
            });
            set({
                items: data.items,
                page: data.page,
                pageSize: data.pageSize,
                totalCount: data.totalCount,
                totalPages: data.totalPages,
                isLoading: false
            });
        } catch (e) {
            set({
                error: extractApiErrorMessage(e, 'Failed to fetch catalog items'),
                isLoading: false
            });
        }
    },

    fetchAdminById: async (id: string) => {
        set({ isDetailsLoading: true, error: null });
        try {
            const project = await CatalogService.getAdminById(id);
            set({ editingProjectDetails: project, isDetailsLoading: false });
            return project;
        } catch (e) {
            set({
                error: extractApiErrorMessage(e, 'Failed to fetch catalog item details'),
                isDetailsLoading: false
            });
            return null;
        }
    },

    createProject: async (data) => {
        set({ isLoading: true, error: null });
        try {
            const newProject = await CatalogService.create(data);
            set({ isLoading: false });
            await get().fetchItems();
            return newProject;
        } catch (e) {
            const errorMessage = extractApiErrorMessage(e, 'Failed to create catalog item');
            set({
                error: errorMessage,
                isLoading: false
            });
            throw e;
        }
    },

    updateProject: async (data) => {
        set({ isLoading: true, error: null });
        try {
            const updated = await CatalogService.update(data);
            set((state) => ({
                items: state.items.map((item) => (item.id === updated.id ? {
                    ...item,
                    name: updated.name,
                    developer: updated.developer,
                    location: updated.location,
                    deliveryDate: updated.deliveryDate,
                    status: updated.status,
                    shortDescription: updated.shortDescription,
                    heroImageUrl: updated.heroImageUrl,
                    isActive: updated.isActive,
                    isFeatured: updated.isFeatured
                } : item)),
                editingProjectDetails: updated,
                isLoading: false
            }));
            return updated;
        } catch (e) {
            const errorMessage = extractApiErrorMessage(e, 'Failed to update catalog item');
            set({
                error: errorMessage,
                isLoading: false
            });
            throw e;
        }
    },

    deleteProject: async (id) => {
        set({ isLoading: true, error: null });
        try {
            await CatalogService.delete(id);
            set({ isLoading: false });
            await get().fetchItems();
        } catch (e) {
            const errorMessage = extractApiErrorMessage(e, 'Failed to delete catalog item');
            set({
                error: errorMessage,
                isLoading: false
            });
            throw e;
        }
    },

    openModal: async (project = null) => {
        set({
            isModalOpen: true,
            editingProject: project,
            editingProjectDetails: null,
            error: null
        });

        if (project?.id) {
            await get().fetchAdminById(project.id);
        }
    },

    closeModal: () => {
        set({
            isModalOpen: false,
            editingProject: null,
            editingProjectDetails: null,
            error: null
        });
    },

    setSelectedProject: (project) => set({ selectedProject: project }),
    setPage: (page) => {
        set({ page });
        get().fetchItems();
    },
    setSearchTerm: (searchTerm) => set({ searchTerm })
}));

export const useRealEstateStore = useCatalogStore;
