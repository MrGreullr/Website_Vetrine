import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ImageIcon, Loader2 } from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import type { MediaAsset } from '@/types/media.types';
import { AssetGridItem, isStatusProcessing } from './AssetGridItem';

export interface MediaSelectLibraryTabProps {
    moduleContext?: string;
    selectedAssets: MediaAsset[];
    recentUploads?: MediaAsset[];
    onToggleSelection: (asset: MediaAsset) => void;
    onAssetsUpdated?: (assets: MediaAsset[]) => void;
}

export const MediaSelectLibraryTab: React.FC<MediaSelectLibraryTabProps> = ({
    moduleContext,
    selectedAssets,
    recentUploads,
    onToggleSelection,
    onAssetsUpdated
}) => {
    const { t } = useTranslation();
    const [assets, setAssets] = useState<MediaAsset[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const [isAllContent, setIsAllContent] = useState<boolean>(!moduleContext);

    // Initial and filtered load
    useEffect(() => {
        const controller = new AbortController();
        const timer = setTimeout(() => {
            (async () => {
                setIsLoading(true);
                try {
                    const result = await MediaService.getPaged({
                        page: 1,
                        pageSize: 20,
                        moduleContext: isAllContent ? undefined : moduleContext,
                        searchTerm: searchTerm.trim() || undefined
                    });

                    if (controller.signal.aborted) return;

                    // Ensure any fresh recent uploads appear immediately at the front
                    let merged = result.items;
                    if (recentUploads && recentUploads.length > 0) {
                        const existingIds = new Set(result.items.map(i => i.id));
                        const missingRecent = recentUploads.filter(u => !existingIds.has(u.id));
                        merged = [...missingRecent, ...result.items];
                    }

                    setAssets(merged);
                    setPage(1);
                    setHasMore(result.hasNextPage);
                    onAssetsUpdated?.(merged);
                } catch (error) {
                    if (!controller.signal.aborted) console.error("Failed to load media", error);
                } finally {
                    if (!controller.signal.aborted) setIsLoading(false);
                }
            })();
        }, 350);

        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [searchTerm, isAllContent, moduleContext, recentUploads, onAssetsUpdated]);

    // Active polling for any assets on screen currently in 'Processing' status
    useEffect(() => {
        const hasProcessing = assets.some(a => isStatusProcessing(a.status));
        if (!hasProcessing) return;

        const intervalId = setInterval(async () => {
            try {
                const result = await MediaService.getPaged({
                    page: 1,
                    pageSize: Math.max(20, assets.length),
                    moduleContext: isAllContent ? undefined : moduleContext,
                    searchTerm: searchTerm.trim() || undefined
                });

                setAssets(prev => {
                    const map = new Map(result.items.map(i => [i.id, i]));
                    return prev.map(a => map.get(a.id) ?? a);
                });

                onAssetsUpdated?.(result.items);
            } catch {
                // Ignore transient polling errors
            }
        }, 2500);

        return () => clearInterval(intervalId);
    }, [assets, isAllContent, moduleContext, searchTerm, onAssetsUpdated]);

    const handleLoadMore = async () => {
        if (isLoading || !hasMore) return;
        const nextPage = page + 1;
        setIsLoading(true);
        try {
            const result = await MediaService.getPaged({
                page: nextPage,
                pageSize: 20,
                moduleContext: isAllContent ? undefined : moduleContext,
                searchTerm: searchTerm.trim() || undefined
            });
            setAssets(prev => {
                const nextList = [...prev, ...result.items];
                onAssetsUpdated?.(nextList);
                return nextList;
            });
            setPage(nextPage);
            setHasMore(result.hasNextPage);
        } catch (error) {
            console.error("Failed to load more media", error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden p-6">
            <div className="flex gap-4 mb-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-caption" />
                    <input
                        type="text"
                        placeholder={t('media.dialog.search', 'Rechercher un média...')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-surface border border-border-subtle rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-text-heading placeholder:text-text-caption"
                    />
                </div>

                {moduleContext && (
                    <div className="flex bg-surface-inset border border-border-subtle rounded-xl p-1 shrink-0 h-[42px]">
                        <button
                            type="button"
                            onClick={() => setIsAllContent(false)}
                            className={`px-4 py-1 text-sm font-medium rounded-lg transition-all cursor-pointer ${!isAllContent
                                ? 'bg-surface shadow-sm text-text-heading'
                                : 'text-text-caption hover:text-text-body'
                                }`}
                        >
                            {t('media.dialog.moduleOnly', 'Module uniquement')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsAllContent(true)}
                            className={`px-4 py-1 text-sm font-medium rounded-lg transition-all cursor-pointer ${isAllContent
                                ? 'bg-surface shadow-sm text-text-heading'
                                : 'text-text-caption hover:text-text-body'
                                }`}
                        >
                            {t('media.dialog.allMedia', 'Tous les médias')}
                        </button>
                    </div>
                )}
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 pr-2 custom-scrollbar">
                {assets.length === 0 && !isLoading ? (
                    <div className="flex flex-col items-center justify-center h-full text-text-caption">
                        <ImageIcon className="w-12 h-12 mb-3 opacity-20" />
                        <p>{t('media.dialog.noMediaFound', 'Aucun média trouvé.')}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {assets.map((asset) => (
                            <AssetGridItem
                                key={asset.id}
                                asset={asset}
                                isSelected={selectedAssets.some(a => a.id === asset.id)}
                                onClick={() => onToggleSelection(asset)}
                            />
                        ))}
                    </div>
                )}

                {isLoading && (
                    <div className="flex justify-center p-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                )}

                {!isLoading && hasMore && assets.length > 0 && (
                    <div className="flex justify-center p-6">
                        <button
                            type="button"
                            onClick={handleLoadMore}
                            className="px-4 py-2 text-sm font-medium bg-surface hover:bg-state-hover border border-border-subtle rounded-lg transition-colors text-text-heading cursor-pointer"
                        >
                            {t('common.loadMore', 'Charger plus')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
