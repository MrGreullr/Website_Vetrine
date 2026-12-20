export type ArchivedEntityType = 'all' | 'media' | 'project' | 'unit' | 'submission';

export interface ArchivedItem {
    id: string;
    title: string;
    entityType: 'media' | 'project' | 'unit' | 'submission';
    entityTypeDisplayName: string;
    subtitle?: string | null;
    thumbnailUrl?: string | null;
    deletedAt?: string | null;
    deletedBy?: string | null;
    createdAt: string;
    dependenciesCount: number;
    usages: string[];
}

export interface GetArchivedItemsParams {
    page?: number;
    pageSize?: number;
    entityType?: string;
    searchTerm?: string;
}

export interface ArchiveCounts {
    total: number;
    media: number;
    projects: number;
    units: number;
    submissions: number;
}

export interface ArchiveDependencyItem {
    targetEntityType: string;
    targetName: string;
    fieldOrRelation: string;
    actionDescription: string;
    locationClue?: string | null;
}

export interface ArchiveUsageDetails {
    id: string;
    entityType: string;
    title: string;
    hasDependencies: boolean;
    dependencies: ArchiveDependencyItem[];
}
