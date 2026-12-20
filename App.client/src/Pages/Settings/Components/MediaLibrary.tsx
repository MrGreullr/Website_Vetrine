import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ImageIcon, Loader2, AlertCircle,
    RefreshCw, Archive, CheckCircle2
} from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import type { MediaAsset, MediaUsage } from '@/types/media.types';

import { 
    isStatusProcessing, 
    getMediaKind 
} from './Media/mediaUtils';
import { MediaFilterToolbar, type MediaTypeFilter } from './Media/MediaFilterToolbar';
import { MediaCard } from './Media/MediaCard';
import { MediaPreviewModal } from './Media/MediaPreviewModal';
import { MediaArchiveModal } from './Media/MediaArchiveModal';
import { MediaDestroyModal } from './Media/MediaDestroyModal';

export const MediaLibrary: React.FC = () => {
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);
    const isPlatformOwner = user?.roles?.includes('Admin') ?? false;

    // View state: 'library' or 'archive'
    const [viewMode, setViewMode] = useState<'library' | 'archive'>('library');

    // Data lists
    const [assets, setAssets] = useState<MediaAsset[]>([]);
    const [archivedAssets, setArchivedAssets] = useState<MediaAsset[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingArchive, setIsLoadingArchive] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState<MediaTypeFilter>('all');

    // Lightbox modal
    const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null);

    // Soft Delete / Archive confirmation modal state
    const [assetToArchive, setAssetToArchive] = useState<MediaAsset | null>(null);
    const [isCheckingUsage, setIsCheckingUsage] = useState(false);
    const [usageResult, setUsageResult] = useState<MediaUsage | null>(null);
    const [isArchiving, setIsArchiving] = useState(false);

    // Permanent Delete modal state (Platform Owner)
    const [assetToDestroy, setAssetToDestroy] = useState<MediaAsset | null>(null);
    const [isCheckingPermanentUsage, setIsCheckingPermanentUsage] = useState(false);
    const [permanentUsageResult, setPermanentUsageResult] = useState<MediaUsage | null>(null);
    const [isPermanentlyDeleting, setIsPermanentlyDeleting] = useState(false);

    // Restore state
    const [restoringId, setRestoringId] = useState<string | null>(null);

    // Auto-dismiss success message
    useEffect(() => {
        if (!successMessage) return;
        const timer = setTimeout(() => setSuccessMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [successMessage]);

    // Load active media
    const loadAssets = useCallback(async () => {
        setError(null);
        try {
            const data = await MediaService.getAll();
            setAssets(data);
        } catch (err: unknown) {
            let message = t('mediaBackoffice.messages.loadError');
            if (err && typeof err === 'object' && 'response' in err) {
                const errWithResponse = err as { response?: { data?: { message?: string } } };
                message = errWithResponse.response?.data?.message ?? message;
            }
            setError(message);
        } finally {
            setIsLoading(false);
        }
    }, [t]);

    // Load archived media
    const loadArchivedAssets = useCallback(async () => {
        if (!isPlatformOwner) return;
        setIsLoadingArchive(true);
        setError(null);
        try {
            const res = await MediaService.getArchived();
            setArchivedAssets(res.items);
        } catch (err: unknown) {
            let message = t('mediaBackoffice.messages.archiveLoadError');
            if (err && typeof err === 'object' && 'response' in err) {
                const errWithResponse = err as { response?: { data?: { message?: string } } };
                message = errWithResponse.response?.data?.message ?? message;
            }
            setError(message);
        } finally {
            setIsLoadingArchive(false);
        }
    }, [isPlatformOwner, t]);

    // Initial load
    useEffect(() => {
        loadAssets();
    }, [loadAssets]);

    // Load archives when switching to archive tab
    useEffect(() => {
        if (viewMode === 'archive' && isPlatformOwner) {
            loadArchivedAssets();
        }
    }, [viewMode, isPlatformOwner, loadArchivedAssets]);

    // Polling for processing assets in active library
    useEffect(() => {
        if (viewMode !== 'library') return;
        const hasProcessingAssets = assets.some(a => isStatusProcessing(a.status));
        if (!hasProcessingAssets) return;

        const intervalId = setInterval(() => {
            MediaService.getAll().then(data => setAssets(data)).catch(() => { });
        }, 3000);

        return () => clearInterval(intervalId);
    }, [assets, viewMode]);

    // Filter items based on search and type
    const activeList = viewMode === 'library' ? assets : archivedAssets;
    const filteredAssets = useMemo(() => {
        return activeList.filter(asset => {
            const matchesSearch = !searchTerm ||
                asset.originalFileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                asset.path.toLowerCase().includes(searchTerm.toLowerCase());

            const kind = getMediaKind(asset);
            const matchesType = typeFilter === 'all' || kind === typeFilter;

            return matchesSearch && matchesType;
        });
    }, [activeList, searchTerm, typeFilter]);

    // Initiate soft delete flow (never delete instantly)
    const handleInitiateArchive = async (asset: MediaAsset) => {
        setAssetToArchive(asset);
        setIsCheckingUsage(true);
        setUsageResult(null);
        setError(null);

        try {
            const usage = await MediaService.checkUsage(asset.id);
            setUsageResult(usage);
        } catch {
            setUsageResult({ isInUse: false, usages: [] });
        } finally {
            setIsCheckingUsage(false);
        }
    };

    // Confirm soft delete
    const handleConfirmArchive = async () => {
        if (!assetToArchive) return;
        setIsArchiving(true);
        setError(null);

        try {
            await MediaService.deleteMedia(assetToArchive.id, true);
            setAssets(prev => prev.filter(a => a.id !== assetToArchive.id));
            if (selectedAsset?.id === assetToArchive.id) setSelectedAsset(null);
            setSuccessMessage(t('mediaBackoffice.messages.archivedSuccess'));
            setAssetToArchive(null);
            if (isPlatformOwner) {
                loadArchivedAssets();
            }
        } catch (err: unknown) {
            let message = t('common.error', 'Error');
            if (err && typeof err === 'object' && 'response' in err) {
                const errWithResponse = err as { response?: { data?: { message?: string } } };
                message = errWithResponse.response?.data?.message ?? message;
            }
            setError(message);
        } finally {
            setIsArchiving(false);
        }
    };

    // Restore media from archive
    const handleRestore = async (asset: MediaAsset) => {
        setRestoringId(asset.id);
        setError(null);

        try {
            const restored = await MediaService.restoreMedia(asset.id);
            setArchivedAssets(prev => prev.filter(a => a.id !== asset.id));
            setAssets(prev => [restored, ...prev]);
            if (selectedAsset?.id === asset.id) setSelectedAsset(null);
            setSuccessMessage(t('mediaBackoffice.messages.restoredSuccess'));
        } catch (err: unknown) {
            let message = t('common.error', 'Error');
            if (err && typeof err === 'object' && 'response' in err) {
                const errWithResponse = err as { response?: { data?: { message?: string } } };
                message = errWithResponse.response?.data?.message ?? message;
            }
            setError(message);
        } finally {
            setRestoringId(null);
        }
    };

    // Initiate permanent delete flow
    const handleInitiatePermanentDelete = async (asset: MediaAsset) => {
        setAssetToDestroy(asset);
        setIsCheckingPermanentUsage(true);
        setPermanentUsageResult(null);
        setError(null);

        try {
            const usage = await MediaService.checkUsage(asset.id);
            setPermanentUsageResult(usage);
        } catch {
            setPermanentUsageResult({ isInUse: false, usages: [] });
        } finally {
            setIsCheckingPermanentUsage(false);
        }
    };

    // Confirm permanent deletion
    const handleConfirmPermanentDelete = async () => {
        if (!assetToDestroy) return;
        setIsPermanentlyDeleting(true);
        setError(null);

        try {
            await MediaService.permanentDeleteMedia(assetToDestroy.id);
            setArchivedAssets(prev => prev.filter(a => a.id !== assetToDestroy.id));
            if (selectedAsset?.id === assetToDestroy.id) setSelectedAsset(null);
            setSuccessMessage(t('mediaBackoffice.messages.destroyedSuccess'));
            setAssetToDestroy(null);
        } catch (err: unknown) {
            let message = t('common.error', 'Error');
            if (err && typeof err === 'object' && 'response' in err) {
                const errWithResponse = err as { response?: { data?: { message?: string } } };
                message = errWithResponse.response?.data?.message ?? message;
            }
            setError(message);
        } finally {
            setIsPermanentlyDeleting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="rounded-2xl border border-border-subtle bg-surface-raised shadow-md p-12 flex justify-center items-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
        );
    }

    return (
        <>
            <div className="rounded-2xl border border-border-subtle bg-surface-raised shadow-md overflow-hidden animate-slide-up">
                {/* Header with View Tabs & Refresh */}
                <div className="p-6 border-b border-border-subtle bg-surface-sunken/30">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-3">
                                <h3 className="font-heading font-bold text-text-heading text-xl tracking-tight">
                                    {viewMode === 'library' ? t('mediaBackoffice.tabs.library') : t('mediaBackoffice.tabs.archive')}
                                </h3>
                                {isPlatformOwner && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                                        {t('common.superAdmin', 'Super Admin')}
                                    </span>
                                )}
                            </div>
                            <p className="text-sm text-text-caption mt-1">
                                {viewMode === 'library'
                                    ? `${assets.length} ${t('mediaBackoffice.telemetry.totalAssets').toLowerCase()}`
                                    : `${archivedAssets.length} ${t('mediaBackoffice.tabs.archive').toLowerCase()}`}
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Platform Owner Archive Switcher */}
                            {isPlatformOwner && (
                                <div className="flex p-1 rounded-xl bg-surface-sunken border border-border-subtle text-xs font-bold">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('library')}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${viewMode === 'library'
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-text-caption hover:text-text-heading'
                                            }`}
                                    >
                                        <ImageIcon className="w-3.5 h-3.5" />
                                        <span>{t('mediaBackoffice.tabs.library')}</span>
                                        <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-primary-foreground/20">
                                            {assets.length}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('archive')}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${viewMode === 'archive'
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-text-caption hover:text-text-heading'
                                            }`}
                                    >
                                        <Archive className="w-3.5 h-3.5" />
                                        <span>{t('mediaBackoffice.tabs.archive')}</span>
                                        {archivedAssets.length > 0 && (
                                            <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                                {archivedAssets.length}
                                            </span>
                                        )}
                                    </button>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={viewMode === 'library' ? loadAssets : loadArchivedAssets}
                                className="p-2 rounded-lg hover:bg-state-hover text-text-caption hover:text-text-heading transition-colors"
                                title={t('mediaBackoffice.toolbar.refreshBtn')}
                            >
                                <RefreshCw className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Filter and Search Bar */}
                    <MediaFilterToolbar
                        searchTerm={searchTerm}
                        onSearchChange={setSearchTerm}
                        typeFilter={typeFilter}
                        onTypeFilterChange={setTypeFilter}
                    />
                </div>

                <div className="p-6">
                    {/* Alerts */}
                    {error && (
                        <div className="mb-4 p-4 rounded-xl flex items-center gap-3 border bg-destructive/10 text-destructive border-destructive/20 animate-fade-in">
                            <AlertCircle className="w-5 h-5 shrink-0" />
                            <p className="text-sm font-medium">{error}</p>
                        </div>
                    )}

                    {successMessage && (
                        <div className="mb-4 p-4 rounded-xl flex items-center gap-3 border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 animate-fade-in">
                            <CheckCircle2 className="w-5 h-5 shrink-0" />
                            <p className="text-sm font-medium">{successMessage}</p>
                        </div>
                    )}

                    {/* Archive notice header */}
                    {viewMode === 'archive' && (
                        <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 flex items-start gap-3">
                            <Archive className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <div className="text-xs space-y-1">
                                <p className="font-bold">{t('mediaBackoffice.tabs.archive')}</p>
                                <p className="text-text-body">
                                    {t('archives.messages.emptyDesc')}
                                </p>
                            </div>
                        </div>
                    )}

                    {isLoadingArchive ? (
                        <div className="py-12 flex justify-center items-center">
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        </div>
                    ) : filteredAssets.length === 0 ? (
                        <div className="text-center py-12 text-text-caption">
                            {viewMode === 'library' ? (
                                <>
                                    <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
                                    <p className="text-sm font-medium">{t('mediaBackoffice.messages.emptyLibrary')}</p>
                                </>
                            ) : (
                                <>
                                    <Archive className="w-12 h-12 mx-auto mb-3 opacity-40" />
                                    <p className="text-sm font-medium">{t('mediaBackoffice.messages.emptyArchive')}</p>
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {filteredAssets.map((asset) => (
                                <MediaCard
                                    key={asset.id}
                                    asset={asset}
                                    viewMode={viewMode}
                                    restoringId={restoringId}
                                    onSelect={setSelectedAsset}
                                    onArchive={handleInitiateArchive}
                                    onRestore={handleRestore}
                                    onDestroy={handleInitiatePermanentDelete}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox / Preview Modal */}
            <MediaPreviewModal
                asset={selectedAsset}
                viewMode={viewMode}
                restoringId={restoringId}
                onClose={() => setSelectedAsset(null)}
                onArchive={handleInitiateArchive}
                onRestore={handleRestore}
                onDestroy={handleInitiatePermanentDelete}
            />

            {/* Move to Archive Modal */}
            <MediaArchiveModal
                asset={assetToArchive}
                isCheckingUsage={isCheckingUsage}
                usageResult={usageResult}
                isArchiving={isArchiving}
                onClose={() => setAssetToArchive(null)}
                onConfirm={handleConfirmArchive}
            />

            {/* Permanent Deletion Modal */}
            <MediaDestroyModal
                asset={assetToDestroy}
                isCheckingPermanentUsage={isCheckingPermanentUsage}
                permanentUsageResult={permanentUsageResult}
                isPermanentlyDeleting={isPermanentlyDeleting}
                onClose={() => setAssetToDestroy(null)}
                onConfirm={handleConfirmPermanentDelete}
            />
        </>
    );
};
