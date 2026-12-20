import React from 'react';
import {
    AlertTriangle,
    X,
    Loader2,
    CheckCircle2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ArchivedItem, ArchiveUsageDetails } from '@/types/archive.types';
import { getEntityConfig } from './archiveUtils';

interface ArchivePermanentDeleteModalProps {
    item: ArchivedItem | null;
    deleteModalError: string | null;
    isCheckingDeleteDeps: boolean;
    deleteUsageDetails: ArchiveUsageDetails | null;
    autoDetach: boolean;
    onAutoDetachChange: (val: boolean) => void;
    isPermanentlyDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const ArchivePermanentDeleteModal: React.FC<ArchivePermanentDeleteModalProps> = ({
    item,
    deleteModalError,
    isCheckingDeleteDeps,
    deleteUsageDetails,
    autoDetach,
    onAutoDetachChange,
    isPermanentlyDeleting,
    onClose,
    onConfirm
}) => {
    const { t } = useTranslation();
    if (!item) return null;

    const entityConf = getEntityConfig(item.entityType);

    return (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-surface-floating rounded-2xl border border-destructive/30 max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-destructive/15 text-destructive">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg sm:text-xl font-heading font-bold text-destructive">
                                {t('archives.deleteModal.title')}
                            </h3>
                            <p className="text-xs text-text-caption">
                                {t('archives.deleteModal.warning', { title: item.title })}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl text-text-caption hover:text-text-heading hover:bg-surface-raised transition-all"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {deleteModalError && (
                    <div className="p-3.5 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-bold">{t('common.error', 'Error:')}</span> {deleteModalError}
                        </div>
                    </div>
                )}

                {/* Subject info */}
                <div className="p-4 rounded-xl bg-surface border border-border-subtle">
                    <div className="text-[11px] uppercase tracking-wider text-text-caption font-semibold">
                        {t('archives.deleteModal.selectedItem', 'Selected Item')}
                    </div>
                    <div className="text-sm font-bold text-text-heading mt-0.5 truncate">
                        {item.title}
                    </div>
                    <div className="text-xs text-text-caption mt-0.5">
                        {t('common.type', 'Type:')} {t(entityConf.labelKey, entityConf.label)}
                    </div>
                </div>

                {/* Dependency Assessment */}
                {isCheckingDeleteDeps ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-xs text-text-caption">
                        <Loader2 className="w-4 h-4 animate-spin text-destructive" />
                        <span>{t('archives.inspectorModal.checking')}</span>
                    </div>
                ) : deleteUsageDetails && deleteUsageDetails.dependencies.length > 0 ? (
                    <div className="space-y-3">
                        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200">
                            <div className="font-bold flex items-center gap-1.5 mb-1 text-amber-800 dark:text-amber-300">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>
                                    {t('archives.inspectorModal.hasDeps', { count: deleteUsageDetails.dependencies.length })}
                                </span>
                            </div>
                            <ul className="mt-2 space-y-1 text-[11px] list-disc list-inside">
                                {deleteUsageDetails.dependencies.map((d, i) => (
                                    <li key={i}>
                                        <span className="font-semibold">{d.targetName}</span> ({d.fieldOrRelation})
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-surface border border-border-subtle cursor-pointer hover:bg-surface-raised transition-all text-xs">
                            <input
                                type="checkbox"
                                checked={autoDetach}
                                onChange={(e) => onAutoDetachChange(e.target.checked)}
                                className="mt-0.5 rounded text-destructive focus:ring-destructive"
                            />
                            <div className="leading-snug">
                                <span className="font-bold text-text-heading">
                                    {t('archives.deleteModal.autoDetachLabel')}
                                </span>
                            </div>
                        </label>
                    </div>
                ) : (
                    <div className="p-3.5 rounded-xl bg-surface border border-border-subtle text-xs text-text-body space-y-1">
                        <p className="font-bold flex items-center gap-1.5 text-text-heading">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            {t('archives.inspectorModal.noDeps')}
                        </p>
                    </div>
                )}

                {/* Modal Actions */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-subtle">
                    <button
                        type="button"
                        disabled={isPermanentlyDeleting}
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-all"
                    >
                        {t('archives.deleteModal.cancelBtn')}
                    </button>
                    <button
                        type="button"
                        disabled={isPermanentlyDeleting || isCheckingDeleteDeps}
                        onClick={onConfirm}
                        className="px-4 py-2.5 rounded-xl text-xs font-bold bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                    >
                        {isPermanentlyDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{isPermanentlyDeleting ? t('archives.deleteModal.deleting') : t('archives.deleteModal.confirmBtn')}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
