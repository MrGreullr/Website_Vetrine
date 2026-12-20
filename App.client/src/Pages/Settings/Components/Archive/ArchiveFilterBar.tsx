import React from 'react';
import {
    Layers,
    Image as ImageIcon,
    Building,
    Home,
    FileText,
    Search,
    X,
    RefreshCw
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ArchivedEntityType, ArchiveCounts } from '@/types/archive.types';

interface ArchiveFilterBarProps {
    activeFilter: ArchivedEntityType;
    onFilterChange: (filter: ArchivedEntityType) => void;
    counts: ArchiveCounts | null;
    searchTerm: string;
    onSearchChange: (value: string) => void;
    isLoading: boolean;
    onRefresh: () => void;
}

export const ArchiveFilterBar: React.FC<ArchiveFilterBarProps> = ({
    activeFilter,
    onFilterChange,
    counts,
    searchTerm,
    onSearchChange,
    isLoading,
    onRefresh
}) => {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Entity Pills */}
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => onFilterChange('all')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeFilter === 'all'
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-surface-raised text-text-body hover:bg-state-hover border border-border-subtle'
                    }`}
                >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{t('archives.filters.all')}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                        {counts?.total ?? 0}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => onFilterChange('media')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeFilter === 'media'
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-surface-raised text-text-body hover:bg-state-hover border border-border-subtle'
                    }`}
                >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{t('archives.filters.media')}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                        {counts?.media ?? 0}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => onFilterChange('project')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeFilter === 'project'
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-surface-raised text-text-body hover:bg-state-hover border border-border-subtle'
                    }`}
                >
                    <Building className="w-3.5 h-3.5" />
                    <span>{t('archives.filters.catalogItems')}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                        {counts?.projects ?? 0}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => onFilterChange('unit')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeFilter === 'unit'
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-surface-raised text-text-body hover:bg-state-hover border border-border-subtle'
                    }`}
                >
                    <Home className="w-3.5 h-3.5" />
                    <span>{t('archives.filters.variants')}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                        {counts?.units ?? 0}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => onFilterChange('submission')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeFilter === 'submission'
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-surface-raised text-text-body hover:bg-state-hover border border-border-subtle'
                    }`}
                >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{t('archives.filters.inquiries')}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                        {counts?.submissions ?? 0}
                    </span>
                </button>
            </div>

            {/* Search Bar & Refresh */}
            <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-72">
                    <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-text-caption" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder={t('archives.filters.searchPlaceholder')}
                        className="w-full ps-9 pe-8 py-2 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading placeholder:text-text-caption focus:outline-none focus:border-secondary transition-all"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-text-caption hover:text-text-heading"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isLoading}
                    title={t('common.refresh', 'Refresh')}
                    className="p-2.5 rounded-xl bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-all disabled:opacity-50"
                >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
            </div>
        </div>
    );
};
