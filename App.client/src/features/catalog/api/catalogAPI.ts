import api from '@/api/axiosInterceptor';
import { useLanguageStore } from '@/stores/language.store';
import type {
    CatalogItemSummaryDto,
    CatalogItemDisplayDto,
    CreateCatalogItemDto,
    UpdateCatalogItemDto,
    CreateItemVariantDto,
    UpdateItemVariantDto,
    ItemVariantDto,
    CatalogPagedRequest,
    PagedResult,
    CatalogCardDto,
    CatalogSearchFilter,
    CatalogFilterOptionsDto
} from '@/features/catalog/types/catalog.type';

const getActiveLang = () => useLanguageStore.getState().language || 'en';

export const CatalogService = {
    getAll: async (params?: CatalogPagedRequest): Promise<PagedResult<CatalogItemSummaryDto>> => {
        const response = await api.get<PagedResult<CatalogItemSummaryDto>>('/admin/catalog', { params });
        return response.data;
    },

    getPublicCatalog: async (params?: CatalogSearchFilter & { page?: number; pageSize?: number }): Promise<PagedResult<CatalogItemSummaryDto>> => {
        const response = await api.get<PagedResult<CatalogItemSummaryDto>>('/catalog/items', {
            params: { ...params, lang: getActiveLang() }
        });
        return response.data;
    },

    getFilterOptions: async (): Promise<CatalogFilterOptionsDto> => {
        const response = await api.get<CatalogFilterOptionsDto>('/catalog/filter-options', {
            params: { lang: getActiveLang() }
        });
        return response.data;
    },

    getPublicCards: async (limit: number = 6): Promise<CatalogCardDto[]> => {
        const response = await api.get<CatalogCardDto[]>('/catalog/cards', {
            params: { limit, lang: getActiveLang() }
        });
        return response.data;
    },

    getFeaturedItems: async (limit: number = 3): Promise<CatalogItemSummaryDto[]> => {
        const response = await api.get<CatalogItemSummaryDto[]>('/catalog/featured-items', {
            params: { limit, lang: getActiveLang() }
        });
        return response.data;
    },

    getAdminById: async (id: string): Promise<CatalogItemDisplayDto> => {
        const response = await api.get<CatalogItemDisplayDto>(`/admin/catalog/${id}`);
        return response.data;
    },

    getPublicById: async (id: string): Promise<CatalogItemDisplayDto> => {
        const response = await api.get<CatalogItemDisplayDto>(`/catalog/items/${id}`, {
            params: { lang: getActiveLang() }
        });
        return response.data;
    },

    create: async (data: CreateCatalogItemDto): Promise<CatalogItemDisplayDto> => {
        const response = await api.post<CatalogItemDisplayDto>('/admin/catalog', data);
        return response.data;
    },

    update: async (data: UpdateCatalogItemDto): Promise<CatalogItemDisplayDto> => {
        const response = await api.put<CatalogItemDisplayDto>(`/admin/catalog/${data.id}`, data);
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/admin/catalog/${id}`);
    },

    addVariant: async (data: CreateItemVariantDto): Promise<ItemVariantDto> => {
        const response = await api.post<ItemVariantDto>('/admin/catalog/variants', data);
        return response.data;
    },

    updateVariant: async (data: UpdateItemVariantDto): Promise<ItemVariantDto> => {
        const response = await api.put<ItemVariantDto>(`/admin/catalog/variants/${data.id}`, data);
        return response.data;
    },

    deleteVariant: async (id: string): Promise<void> => {
        await api.delete(`/admin/catalog/variants/${id}`);
    },

    // Backwards-compatible aliases
    getPublicProperties: async (limit: number = 6): Promise<CatalogCardDto[]> => {
        return CatalogService.getPublicCards(limit);
    },
    getFeaturedProjects: async (limit: number = 3): Promise<CatalogItemSummaryDto[]> => {
        return CatalogService.getFeaturedItems(limit);
    },
    addUnit: async (data: CreateItemVariantDto): Promise<ItemVariantDto> => {
        return CatalogService.addVariant(data);
    },
    updateUnit: async (data: UpdateItemVariantDto): Promise<ItemVariantDto> => {
        return CatalogService.updateVariant(data);
    },
    deleteUnit: async (id: string): Promise<void> => {
        return CatalogService.deleteVariant(id);
    }
};

export const RealEstateService = CatalogService;
