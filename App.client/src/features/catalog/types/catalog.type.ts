export const DEFAULT_CATALOG_COMMITMENTS: string[] = [
    'Compliant with industry regulatory standards and certification boards.',
    'Ten-year warranty and ongoing quality control by accredited inspectors.',
    'Guaranteed escrow and milestone escrow protections.',
    'Verified individual notary deeds and transparent contract terms.'
];

export const DEFAULT_PROJECT_COMMITMENTS = DEFAULT_CATALOG_COMMITMENTS;

export interface ItemStatDto {
    label: string;
    value: string;
}
export type StatDto = ItemStatDto;

export interface OverviewImageDto {
    mediaAssetId: string | null;
    src?: string | null;
    alt: string;
    title: string;
    category: string;
    heightClass: string;
}
export type VisionImageDto = OverviewImageDto;

export interface ItemOverviewDto {
    headline: string;
    paragraphs: string[];
    quoteText: string;
    quoteAuthor: string;
    images: OverviewImageDto[];
}
export type VisionDto = ItemOverviewDto;

export interface ItemSpecificationDto {
    iconName: string;
    title: string;
    description: string;
}
export type SpecificationDto = ItemSpecificationDto;

export interface ItemSpecificationsDto {
    mainSpecs: ItemSpecificationDto[];
    techHighlights: ItemSpecificationDto[];
}
export type MaterialsDto = ItemSpecificationsDto;

export interface CatalogItemTranslationDto {
    name?: string | null;
    developer?: string | null;
    location?: string | null;
    deliveryDate?: string | null;
    status?: string | null;
    shortDescription?: string | null;
    discountText?: string | null;
    seoDescription?: string | null;
    seoKeywords?: string[] | null;
    stats?: ItemStatDto[] | null;
    visionHeadline?: string | null;
    visionParagraphs?: string[] | null;
    visionQuoteText?: string | null;
    visionQuoteAuthor?: string | null;
    mainSpecs?: ItemSpecificationDto[] | null;
    techHighlights?: ItemSpecificationDto[] | null;
    commitments?: string[] | null;
}

export interface ItemVariantTranslationDto {
    title?: string | null;
    typology?: string | null;
    level?: string | null;
    discountText?: string | null;
    rooms?: string[] | null;
}

export interface ItemVariantDto {
    id: string;
    projectId: string; // Keep projectId or itemId alias for DB/API consistency
    level: string;
    typology: string;
    title: string;
    dimensionSpec: string;
    surfaceExt: string;
    price: number | null;
    originalPrice?: number | null;
    hasDiscount?: boolean;
    discountText?: string | null;
    bedrooms: number;
    bathrooms: number;
    status: string;
    rooms: string[];
    isFeatured: boolean;
    coverImageUrl?: string | null;
    blueprintUrl?: string | null;
    coverImageMediaAssetId?: string | null;
    blueprintMediaAssetId?: string | null;
    translations?: Record<string, ItemVariantTranslationDto> | null;
}
export type UnitDto = ItemVariantDto;

export interface CatalogItemDisplayDto {
    id: string;
    slug?: string;
    name: string;
    developer: string;
    location: string;
    deliveryDate: string;
    status: string;
    shortDescription: string;
    seoDescription?: string | null;
    seoKeywords?: string[];
    isActive: boolean;
    isFeatured?: boolean;
    hasDiscount?: boolean;
    discountText?: string | null;
    heroImageUrl?: string | null;
    heroImageMediaAssetId?: string | null;
    galleryImageUrls: string[];
    galleryMediaAssetIds: string[];
    availableTypologies: string[];
    stats: ItemStatDto[];
    vision: ItemOverviewDto;
    materials: ItemSpecificationsDto;
    commitments?: string[];
    units: ItemVariantDto[];
    translations?: Record<string, CatalogItemTranslationDto> | null;
}
export type ProjectDisplayDto = CatalogItemDisplayDto;

export interface CatalogItemSummaryDto {
    id: string;
    slug?: string;
    name: string;
    developer: string;
    location: string;
    deliveryDate: string;
    status: string;
    shortDescription: string;
    seoDescription?: string | null;
    seoKeywords?: string[];
    isActive: boolean;
    isFeatured?: boolean;
    hasDiscount?: boolean;
    discountText?: string | null;
    heroImageUrl?: string | null;
    totalUnits: number;
    translations?: Record<string, CatalogItemTranslationDto> | null;
}
export type ProjectSummaryDto = CatalogItemSummaryDto;

export interface CreateOverviewImageDto {
    mediaAssetId?: string | null;
    alt: string;
    title: string;
    category: string;
    heightClass: string;
}
export type CreateVisionImageDto = CreateOverviewImageDto;

export interface CreateItemOverviewDto {
    headline: string;
    paragraphs: string[];
    quoteText: string;
    quoteAuthor: string;
    images: CreateOverviewImageDto[];
}
export type CreateProjectVisionDto = CreateItemOverviewDto;

export interface CreateItemSpecificationsDto {
    mainSpecs: ItemSpecificationDto[];
    techHighlights: ItemSpecificationDto[];
}
export type CreateProjectMaterialsDto = CreateItemSpecificationsDto;

export interface CreateCatalogItemDto {
    name: string;
    slug?: string;
    developer: string;
    location: string;
    deliveryDate: string;
    status: string;
    shortDescription: string;
    seoDescription?: string | null;
    seoKeywords?: string[];
    isActive: boolean;
    isFeatured?: boolean;
    hasDiscount?: boolean;
    discountText?: string | null;
    heroImageMediaAssetId?: string | null;
    galleryMediaAssetIds?: string[];
    stats?: ItemStatDto[];
    vision?: CreateItemOverviewDto;
    materials?: CreateItemSpecificationsDto;
    commitments?: string[];
    translations?: Record<string, CatalogItemTranslationDto> | null;
}
export type CreateRealEstateProjectDto = CreateCatalogItemDto;

export interface UpdateCatalogItemDto extends CreateCatalogItemDto {
    id: string;
}
export type UpdateRealEstateProjectDto = UpdateCatalogItemDto;

export interface CreateItemVariantDto {
    projectId: string;
    level: string;
    typology: string;
    title: string;
    dimensionSpec: string;
    surfaceExt: string;
    price?: number | null;
    originalPrice?: number | null;
    hasDiscount?: boolean;
    discountText?: string | null;
    bedrooms: number;
    bathrooms: number;
    status: string;
    rooms: string[];
    isFeatured: boolean;
    coverImageMediaAssetId?: string | null;
    blueprintMediaAssetId?: string | null;
    translations?: Record<string, ItemVariantTranslationDto> | null;
}
export type CreateProjectUnitDto = CreateItemVariantDto;

export interface UpdateItemVariantDto {
    id: string;
    level: string;
    typology: string;
    title: string;
    dimensionSpec: string;
    surfaceExt: string;
    price?: number | null;
    originalPrice?: number | null;
    hasDiscount?: boolean;
    discountText?: string | null;
    bedrooms: number;
    bathrooms: number;
    status: string;
    rooms: string[];
    isFeatured: boolean;
    coverImageMediaAssetId?: string | null;
    blueprintMediaAssetId?: string | null;
    translations?: Record<string, ItemVariantTranslationDto> | null;
}
export type UpdateProjectUnitDto = UpdateItemVariantDto;

export interface CatalogPagedRequest {
    page?: number;
    pageSize?: number;
    searchTerm?: string;
    location?: string;
    status?: string;
    typology?: string;
    isFeatured?: boolean;
}
export type RealEstatePagedRequest = CatalogPagedRequest;

export interface PagedResult<T> {
    items: T[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

export interface CatalogCardDto {
    id: string;
    projectId: string;
    title: string;
    projectName: string;
    location: string;
    typology: string;
    status: string;
    price: number | null;
    originalPrice?: number | null;
    hasDiscount?: boolean;
    discountText?: string | null;
    slug?: string | null;
    dimensionSpec: string;
    bedrooms: number;
    bathrooms: number;
    imageUrl?: string | null;
    href: string;
}
export type PropertyCardDto = CatalogCardDto;

export interface CatalogSearchFilter {
    location?: string;
    typology?: string;
    status?: string;
    searchTerm?: string;
    isFeatured?: boolean;
}

export interface CatalogFilterOptionsDto {
    locations: string[];
    typologies: string[];
    statuses: string[];
}
