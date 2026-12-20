import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    CheckCircle2,
    Loader2,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { ArchiveService } from '@/features/archive/archive.service';
import type {
    ArchivedItem,
    ArchivedEntityType,
    ArchiveCounts,
    ArchiveUsageDetails,
} from '@/types/archive.types';

import { ArchiveHeaderKpis } from './Archive/ArchiveHeaderKpis';
import { ArchiveFilterBar } from './Archive/ArchiveFilterBar';
import { ArchivedItemCard } from './Archive/ArchivedItemCard';
import { ArchiveDependencyInspectorModal } from './Archive/ArchiveDependencyInspectorModal';
import { ArchivePermanentDeleteModal } from './Archive/ArchivePermanentDeleteModal';

export const GlobalArchivePanel: React.FC = () => {
    const { t } = useTranslation();
    // 1. Data state
    const [counts, setCounts] = useState<ArchiveCounts | null>(null);
    const [items, setItems] = useState<ArchivedItem[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [totalPages, setTotalPages] = useState<number>(1);
    const [page, setPage] = useState<number>(1);
    const pageSize = 15;

    // 2. Filter state
    const [activeFilter, setActiveFilter] = useState<ArchivedEntityType>('all');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [debouncedSearch, setDebouncedSearch] = useState<string>('');

    // 3. UI Status state
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [restoringId, setRestoringId] = useState<string | null>(null);

    // 4. Dependency Inspector Modal state
    const [inspectingItem, setInspectingItem] = useState<ArchivedItem | null>(null);
    const [isInspecting, setIsInspecting] = useState<boolean>(false);
    const [usageDetails, setUsageDetails] = useState<ArchiveUsageDetails | null>(null);
    const [inspectError, setInspectError] = useState<string | null>(null);

    // 5. Permanent Deletion Modal state
    const [itemToDelete, setItemToDelete] = useState<ArchivedItem | null>(null);
    const [isCheckingDeleteDeps, setIsCheckingDeleteDeps] = useState<boolean>(false);
    const [deleteUsageDetails, setDeleteUsageDetails] = useState<ArchiveUsageDetails | null>(null);
    const [autoDetach, setAutoDetach] = useState<boolean>(true);
    const [isPermanentlyDeleting, setIsPermanentlyDeleting] = useState<boolean>(false);
    const [deleteModalError, setDeleteModalError] = useState<string | null>(null);

    // Debounce search input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1);
        }, 350);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    // Fetch counts and items
    const loadData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [countsRes, pagedRes] = await Promise.all([
                ArchiveService.getCounts(),
                ArchiveService.getItems({
                    page,
                    pageSize,
                    entityType: activeFilter === 'all' ? undefined : activeFilter,
                    searchTerm: debouncedSearch.trim() || undefined,
                }),
            ]);
            setCounts(countsRes);
            setItems(pagedRes.items);
            setTotalCount(pagedRes.totalCount);
            setTotalPages(pagedRes.totalPages || 1);
        } catch (err: unknown) {
            console.error('Failed to load global archive data:', err);
            setError(t('archives.messages.loadError'));
        } finally {
            setIsLoading(false);
        }
    }, [page, activeFilter, debouncedSearch, t]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Handle Restore Action
    const handleRestore = async (item: ArchivedItem) => {
        setRestoringId(item.id);
        setError(null);
        setSuccessMessage(null);
        try {
            const res = await ArchiveService.restoreItem(item.entityType, item.id);
            setSuccessMessage(res.message || t('archives.messages.restoredSuccess', { title: item.title }));
            if (inspectingItem?.id === item.id) {
                setInspectingItem(null);
            }
            await loadData();
        } catch (err: unknown) {
            console.error('Failed to restore item:', err);
            setError(t('archives.messages.restoreError', { title: item.title }));
        } finally {
            setRestoringId(null);
        }
    };

    // Open Dependency Inspector
    const handleOpenInspector = async (item: ArchivedItem) => {
        setInspectingItem(item);
        setIsInspecting(true);
        setInspectError(null);
        setUsageDetails(null);
        try {
            const details = await ArchiveService.getDependencies(item.entityType, item.id);
            setUsageDetails(details);
        } catch (err: unknown) {
            console.error('Failed to inspect dependencies:', err);
            setInspectError(t('archives.messages.inspectError'));
        } finally {
            setIsInspecting(false);
        }
    };

    // Open Permanent Deletion Modal
    const handleOpenPermanentDelete = async (item: ArchivedItem) => {
        setItemToDelete(item);
        setAutoDetach(true);
        setDeleteModalError(null);
        setIsCheckingDeleteDeps(true);
        setDeleteUsageDetails(null);
        try {
            const details = await ArchiveService.getDependencies(item.entityType, item.id);
            setDeleteUsageDetails(details);
        } catch (err: unknown) {
            console.error('Failed to inspect dependencies for delete:', err);
        } finally {
            setIsCheckingDeleteDeps(false);
        }
    };

    // Confirm Permanent Delete
    const handleConfirmPermanentDelete = async () => {
        if (!itemToDelete) return;
        setIsPermanentlyDeleting(true);
        setDeleteModalError(null);
        setError(null);
        setSuccessMessage(null);
        try {
            await ArchiveService.permanentlyDeleteItem(itemToDelete.entityType, itemToDelete.id, autoDetach);
            setSuccessMessage(t('archives.messages.deletedSuccess', { title: itemToDelete.title }));
            setItemToDelete(null);
            if (inspectingItem?.id === itemToDelete.id) {
                setInspectingItem(null);
            }
            await loadData();
        } catch (err: unknown) {
            console.error('Permanent delete failed:', err);
            const msg = err instanceof Error ? err.message : t('archives.messages.deleteError');
            setDeleteModalError(msg);
            setError(msg);
        } finally {
            setIsPermanentlyDeleting(false);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header with Luxury Editorial Tone & KPIs */}
            <ArchiveHeaderKpis counts={counts} />

            {/* Notification Banners */}
            {successMessage && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3 text-xs animate-slide-up">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{successMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSuccessMessage(null)}
                        className="text-emerald-700 hover:text-emerald-900 dark:hover:text-emerald-100"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {error && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive flex items-center justify-between gap-3 text-xs animate-slide-up">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        className="hover:opacity-80"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Controls: Entity Type Pills & Live Search */}
            <ArchiveFilterBar
                activeFilter={activeFilter}
                onFilterChange={(f) => { setActiveFilter(f); setPage(1); }}
                counts={counts}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                isLoading={isLoading}
                onRefresh={loadData}
            />

            {/* Content List / Table */}
            {isLoading ? (
                <div className="p-16 rounded-2xl bg-surface border border-border-subtle flex flex-col items-center justify-center gap-3 text-text-caption">
                    <Loader2 className="w-8 h-8 animate-spin text-secondary" />
                    <span className="text-xs font-medium">{t('common.loading', 'Loading...')}</span>
                </div>
            ) : items.length === 0 ? (
                <div className="p-16 rounded-2xl bg-surface border border-dashed border-border flex flex-col items-center justify-center text-center">
                    <div className="p-4 rounded-2xl bg-surface-raised text-text-caption mb-3">
                        <CheckCircle2 className="w-8 h-8 text-secondary" />
                    </div>
                    <h3 className="text-base font-heading font-bold text-text-heading">
                        {t('archives.messages.emptyTitle')}
                    </h3>
                    <p className="mt-1 text-xs text-text-caption max-w-sm">
                        {debouncedSearch
                            ? t('archives.messages.noSearchMatches', 'No archived items match "{{query}}".', { query: debouncedSearch })
                            : t('archives.messages.emptyDesc')}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {items.map((item) => (
                        <ArchivedItemCard
                            key={`${item.entityType}-${item.id}`}
                            item={item}
                            isRestoring={restoringId === item.id}
                            onInspect={handleOpenInspector}
                            onRestore={handleRestore}
                            onPermanentDelete={handleOpenPermanentDelete}
                        />
                    ))}
                </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-border-subtle text-xs text-text-caption">
                    <div>
                        {t('common.pageOf', 'Page {{page}} of {{total}} ({{count}} items)', { page, total: totalPages, count: totalCount })}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={page <= 1 || isLoading}
                            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                            className="px-3 py-1.5 rounded-lg bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-all disabled:opacity-40 flex items-center gap-1"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>{t('common.previous', 'Previous')}</span>
                        </button>
                        <button
                            type="button"
                            disabled={page >= totalPages || isLoading}
                            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                            className="px-3 py-1.5 rounded-lg bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-all disabled:opacity-40 flex items-center gap-1"
                        >
                            <span>{t('common.next', 'Next')}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}

            {/* 1. DEPENDENCY INSPECTOR MODAL */}
            <ArchiveDependencyInspectorModal
                item={inspectingItem}
                isInspecting={isInspecting}
                inspectError={inspectError}
                usageDetails={usageDetails}
                onClose={() => setInspectingItem(null)}
                onRestore={handleRestore}
                onOpenPermanentDelete={handleOpenPermanentDelete}
            />

            {/* 2. PERMANENT DELETION MODAL */}
            <ArchivePermanentDeleteModal
                item={itemToDelete}
                deleteModalError={deleteModalError}
                isCheckingDeleteDeps={isCheckingDeleteDeps}
                deleteUsageDetails={deleteUsageDetails}
                autoDetach={autoDetach}
                onAutoDetachChange={setAutoDetach}
                isPermanentlyDeleting={isPermanentlyDeleting}
                onClose={() => setItemToDelete(null)}
                onConfirm={handleConfirmPermanentDelete}
            />
        </div>
    );
};
