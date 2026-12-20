import React from 'react';
import { ShieldAlert, X, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MediaAsset, MediaUsage } from '@/types/media.types';

interface MediaDestroyModalProps {
    asset: MediaAsset | null;
    isCheckingPermanentUsage: boolean;
    permanentUsageResult: MediaUsage | null;
    isPermanentlyDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const MediaDestroyModal: React.FC<MediaDestroyModalProps> = ({
    asset,
    isCheckingPermanentUsage,
    permanentUsageResult,
    isPermanentlyDeleting,
    onClose,
    onConfirm
}) => {
    const { t } = useTranslation();
    if (!asset) return null;

    return (
        <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
            onClick={() => !isPermanentlyDeleting && onClose()}
        >
            <div
                className="relative max-w-lg w-full bg-surface-raised border border-destructive/30 rounded-2xl shadow-2xl p-6 overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-destructive/10 text-destructive shrink-0">
                        <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-heading font-bold text-destructive text-lg">
                            {t('mediaBackoffice.modals.destroyTitle')}
                        </h3>
                        <p className="text-xs text-text-caption mt-0.5 truncate">
                            {asset.originalFileName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => !isPermanentlyDeleting && onClose()}
                        className="p-1 rounded-lg text-text-caption hover:text-text-heading"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Usage & Warning Section */}
                <div className="mt-5 space-y-4">
                    {isCheckingPermanentUsage ? (
                        <div className="p-4 rounded-xl bg-surface-sunken flex items-center justify-center gap-3 text-xs text-text-caption">
                            <Loader2 className="w-4 h-4 animate-spin text-destructive" />
                            <span>{t('archives.inspectorModal.checking')}</span>
                        </div>
                    ) : permanentUsageResult?.isInUse ? (
                        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive">
                            <div className="flex items-center gap-2 font-bold text-xs mb-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{t('mediaBackoffice.modals.inUseWarning', { count: permanentUsageResult.usages.length })}</span>
                            </div>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                                {permanentUsageResult.usages.map((u, i) => (
                                    <li key={i} className="truncate">{u}</li>
                                ))}
                            </ul>
                            <p className="mt-3 text-[11px] font-semibold opacity-90">
                                {t('mediaBackoffice.modals.destroyDesc', { name: asset.originalFileName })}
                            </p>
                        </div>
                    ) : (
                        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs space-y-2">
                            <p className="font-bold flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                {t('archives.deleteModal.title')}
                            </p>
                            <p className="text-text-body">
                                {t('mediaBackoffice.modals.destroyDesc', { name: asset.originalFileName })}
                            </p>
                        </div>
                    )}
                </div>

                {/* Modal Action Buttons */}
                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        disabled={isPermanentlyDeleting}
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-text-body hover:bg-state-hover border border-border-subtle transition-all"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        type="button"
                        disabled={isCheckingPermanentUsage || isPermanentlyDeleting}
                        onClick={onConfirm}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-sm flex items-center gap-2 transition-all disabled:opacity-40"
                    >
                        {isPermanentlyDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {t('mediaBackoffice.modals.confirmDestroy')}
                    </button>
                </div>
            </div>
        </div>
    );
};
