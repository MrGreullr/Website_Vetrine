import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    X, Image as ImageIcon, UploadCloud,
    CheckCircle2, Loader2
} from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import type { MediaAsset } from '@/types/media.types';
import { isStatusProcessing, isStatusFailed, isStatusReady } from './AssetGridItem';
import { MediaSelectLibraryTab } from './MediaSelectLibraryTab';
import { MediaSelectUploadTab } from './MediaSelectUploadTab';

export { isStatusProcessing, isStatusFailed, isStatusReady };

export interface MediaSelectDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (assets: MediaAsset[]) => void;
    multiple?: boolean;
    moduleContext?: string;
    acceptedFileTypes?: string;
}

export const MediaSelectDialog: React.FC<MediaSelectDialogProps> = ({
    isOpen,
    onClose,
    onSelect,
    multiple = false,
    moduleContext,
    acceptedFileTypes
}) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'library' | 'upload'>('library');
    const [selectedAssets, setSelectedAssets] = useState<MediaAsset[]>([]);
    const [recentUploads, setRecentUploads] = useState<MediaAsset[]>([]);
    const [wasOpen, setWasOpen] = useState(false);

    // Reset state when dialog opens/closes
    if (isOpen && !wasOpen) {
        setWasOpen(true);
        setSelectedAssets([]);
        setRecentUploads([]);
        setActiveTab('library');
    } else if (!isOpen && wasOpen) {
        setWasOpen(false);
    }

    // Active polling for any selected assets still in 'Processing' status
    useEffect(() => {
        if (!isOpen) return;

        const processingItems = selectedAssets.filter(a => isStatusProcessing(a.status));
        if (processingItems.length === 0) return;

        const intervalId = setInterval(async () => {
            try {
                const refreshed = await Promise.all(
                    processingItems.map(item => MediaService.getMediaById(item.id).catch(() => null))
                );

                setSelectedAssets(prev => {
                    let hasChanged = false;
                    const next = prev.map(item => {
                        const match = refreshed.find(r => r && r.id === item.id);
                        if (match && match.status !== item.status) {
                            hasChanged = true;
                            return match;
                        }
                        return item;
                    });
                    return hasChanged ? next : prev;
                });
            } catch {
                // Ignore transient polling network errors
            }
        }, 2500);

        return () => clearInterval(intervalId);
    }, [isOpen, selectedAssets]);

    const handleToggleSelection = (asset: MediaAsset) => {
        if (isStatusProcessing(asset.status) || isStatusFailed(asset.status)) return;

        setSelectedAssets(prev => {
            const isSelected = prev.some(a => a.id === asset.id);
            if (isSelected) return prev.filter(a => a.id !== asset.id);
            if (!multiple) return [asset];
            return [...prev, asset];
        });
    };

    const handleUploadComplete = (newAssets: MediaAsset[]) => {
        setRecentUploads(newAssets);
        setSelectedAssets(prev => multiple ? [...prev, ...newAssets] : [newAssets[0]]);
        setActiveTab('library');
    };

    const handleLibraryAssetsUpdated = useCallback((libraryAssets: MediaAsset[]) => {
        setSelectedAssets(prev => {
            let hasChanged = false;
            const updated = prev.map(sel => {
                if (isStatusProcessing(sel.status)) {
                    const match = libraryAssets.find(a => a.id === sel.id);
                    if (match && !isStatusProcessing(match.status)) {
                        hasChanged = true;
                        return match;
                    }
                }
                return sel;
            });
            return hasChanged ? updated : prev;
        });
    }, []);

    const isAnySelectedProcessing = selectedAssets.some(a => isStatusProcessing(a.status));

    const handleConfirm = () => {
        if (selectedAssets.length === 0 || isAnySelectedProcessing) return;
        onSelect(selectedAssets);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="bg-surface border border-border-subtle rounded-2xl shadow-xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden"
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface/50 shrink-0">
                    <div>
                        <h2 className="text-xl font-heading font-bold text-text-heading">
                            {t('media.dialog.selectMediaTitle', 'Sélectionner des Médias')}
                        </h2>
                        <p className="text-sm text-text-caption mt-0.5">
                            {t('media.dialog.selectMediaDesc', 'Choisissez des fichiers dans votre bibliothèque ou téléversez-en de nouveaux.')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-state-hover text-text-caption hover:text-text-heading transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-6 px-6 border-b border-border-subtle bg-surface-inset/50 shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveTab('library')}
                        className={`flex items-center gap-2 py-4 text-sm font-bold border-b-2 transition-all cursor-pointer ${activeTab === 'library'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-text-body hover:text-text-heading'
                            }`}
                    >
                        <ImageIcon className="w-4 h-4" />
                        {t('settings.page.mediaLibraryTab', 'Médiathèque')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('upload')}
                        className={`flex items-center gap-2 py-4 text-sm font-bold border-b-2 transition-all cursor-pointer ${activeTab === 'upload'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-text-body hover:text-text-heading'
                            }`}
                    >
                        <UploadCloud className="w-4 h-4" />
                        {t('settings.mediaLibrary.uploadMedia', 'Téléverser des Médias')}
                    </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-hidden flex flex-col bg-surface-sunken/20">
                    {activeTab === 'library' ? (
                        <MediaSelectLibraryTab
                            moduleContext={moduleContext}
                            selectedAssets={selectedAssets}
                            recentUploads={recentUploads}
                            onToggleSelection={handleToggleSelection}
                            onAssetsUpdated={handleLibraryAssetsUpdated}
                        />
                    ) : (
                        <MediaSelectUploadTab
                            moduleContext={moduleContext}
                            acceptedFileTypes={acceptedFileTypes}
                            onUploadComplete={handleUploadComplete}
                        />
                    )}
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-border-subtle bg-surface shrink-0">
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm text-text-caption font-medium">
                            {selectedAssets.length > 0
                                ? t('media.dialog.assetsSelected', '{{count}} média(s) sélectionné(s)', { count: selectedAssets.length })
                                : t('media.dialog.noAssetsSelected', 'Aucun média sélectionné')}
                        </p>
                        {isAnySelectedProcessing && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                {t('media.dialog.optimizing', 'Optimisation WebP en arrière-plan...')}
                            </span>
                        )}
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 text-sm font-bold text-text-body hover:text-text-heading hover:bg-state-hover rounded-xl transition-all cursor-pointer"
                        >
                            {t('media.dialog.cancel', 'Annuler')}
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={selectedAssets.length === 0 || isAnySelectedProcessing}
                            className="px-5 py-2.5 text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm cursor-pointer"
                        >
                            {isAnySelectedProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>{t('media.dialog.processingWait', 'Traitement...')}</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>{t('media.dialog.confirm', 'Confirmer la Sélection')}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
