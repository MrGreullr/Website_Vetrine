import React from 'react';
import { Archive, X, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MediaAsset, MediaUsage } from '@/types/media.types';

interface MediaArchiveModalProps {
    asset: MediaAsset | null;
    isCheckingUsage: boolean;
    usageResult: MediaUsage | null;
    isArchiving: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const MediaArchiveModal: React.FC<MediaArchiveModalProps> = ({
    asset,
    isCheckingUsage,
    usageResult,
    isArchiving,
    onClose,
    onConfirm
}) => {
    const { t } = useTranslation();
    if (!asset) return null;

    return (
        <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
            onClick={() => !isArchiving && onClose()}
        >
            <div
                className="relative max-w-lg w-full bg-surface-raised border border-border-subtle rounded-2xl shadow-2xl p-6 overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                        <Archive className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-heading font-bold text-text-heading text-lg">
                            {t('mediaBackoffice.modals.archiveTitle')}
                        </h3>
                        <p className="text-xs text-text-caption mt-0.5 truncate">
                            {asset.originalFileName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => !isArchiving && onClose()}
                        className="p-1 rounded-lg text-text-caption hover:text-text-heading"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Usage Check Section */}
                <div className="mt-5 space-y-4">
                    {isCheckingUsage ? (
                        <div className="p-4 rounded-xl bg-surface-sunken flex items-center justify-center gap-3 text-xs text-text-caption">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span>{t('archives.inspectorModal.checking')}</span>
                        </div>
                    ) : usageResult?.isInUse ? (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200">
                            <div className="flex items-center gap-2 font-bold text-xs mb-2 text-amber-700 dark:text-amber-300">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{t('mediaBackoffice.modals.inUseWarning', { count: usageResult.usages.length })}</span>
                            </div>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                                {usageResult.usages.map((u, i) => (
                                    <li key={i} className="truncate">{u}</li>
                                ))}
                            </ul>
                            <p className="mt-3 text-[11px] text-amber-800/80 dark:text-amber-300/80">
                                {t('mediaBackoffice.modals.archiveDesc', { name: asset.originalFileName })}
                            </p>
                        </div>
                    ) : (
                        <div className="p-4 rounded-xl bg-surface-sunken border border-border-subtle text-xs text-text-body">
                            <p>
                                {t('mediaBackoffice.modals.archiveDesc', { name: asset.originalFileName })}
                            </p>
                        </div>
                    )}
                </div>

                {/* Modal Action Buttons */}
                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        disabled={isArchiving}
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-text-body hover:bg-state-hover border border-border-subtle transition-all"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        type="button"
                        disabled={isCheckingUsage || isArchiving}
                        onClick={onConfirm}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                    >
                        {isArchiving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {t('mediaBackoffice.modals.confirmArchive')}
                    </button>
                </div>
            </div>
        </div>
    );
};
