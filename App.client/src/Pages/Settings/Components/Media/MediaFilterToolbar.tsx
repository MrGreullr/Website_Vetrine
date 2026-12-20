import React from 'react';
import { Search, X, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type MediaTypeFilter = 'all' | 'image' | 'video' | 'pdf' | 'url';

interface MediaFilterToolbarProps {
    searchTerm: string;
    onSearchChange: (value: string) => void;
    typeFilter: MediaTypeFilter;
    onTypeFilterChange: (type: MediaTypeFilter) => void;
}

export const MediaFilterToolbar: React.FC<MediaFilterToolbarProps> = ({
    searchTerm,
    onSearchChange,
    typeFilter,
    onTypeFilterChange
}) => {
    const { t } = useTranslation();

    return (
        <div className="mt-4 pt-4 border-t border-border-subtle/50 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-text-caption" />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={t('mediaBackoffice.toolbar.searchPlaceholder')}
                    className="w-full ps-9 pe-8 py-2 text-xs rounded-xl bg-surface-inset border border-border-subtle text-text-heading focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
                {searchTerm && (
                    <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        className="absolute end-3 top-1/2 -translate-y-1/2 text-text-caption hover:text-text-heading"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
                <Filter className="w-3.5 h-3.5 text-text-caption shrink-0 me-1" />
                {(['all', 'image', 'video', 'pdf', 'url'] as const).map((type) => (
                    <button
                        key={type}
                        type="button"
                        onClick={() => onTypeFilterChange(type)}
                        className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${typeFilter === type
                            ? 'bg-primary/10 text-primary border border-primary/30 font-bold'
                            : 'text-text-caption hover:bg-surface-inset border border-transparent'
                            }`}
                    >
                        {type === 'all' && t('mediaBackoffice.toolbar.all')}
                        {type === 'image' && t('mediaBackoffice.toolbar.images')}
                        {type === 'video' && t('mediaBackoffice.toolbar.videos')}
                        {type === 'pdf' && t('mediaBackoffice.toolbar.documents')}
                        {type === 'url' && t('mediaBackoffice.toolbar.externalBtn')}
                    </button>
                ))}
            </div>
        </div>
    );
};
