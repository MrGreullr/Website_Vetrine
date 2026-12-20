import React from 'react';
import {
    Info,
    X,
    Loader2,
    AlertTriangle,
    CheckCircle2,
    RotateCcw,
    Trash2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ArchivedItem, ArchiveUsageDetails } from '@/types/archive.types';
import { getEntityConfig } from './archiveUtils';

interface ArchiveDependencyInspectorModalProps {
    item: ArchivedItem | null;
    isInspecting: boolean;
    inspectError: string | null;
    usageDetails: ArchiveUsageDetails | null;
    onClose: () => void;
    onRestore: (item: ArchivedItem) => void;
    onOpenPermanentDelete: (item: ArchivedItem) => void;
}

export const ArchiveDependencyInspectorModal: React.FC<ArchiveDependencyInspectorModalProps> = ({
    item,
    isInspecting,
    inspectError,
    usageDetails,
    onClose,
    onRestore,
    onOpenPermanentDelete
}) => {
    const { t } = useTranslation();
    if (!item) return null;

    const entityConf = getEntityConfig(item.entityType);

    return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-surface-floating rounded-2xl border border-border max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
                {/* Modal Header */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-secondary/15 text-secondary border border-secondary/30 mb-2">
                            <Info className="w-3 h-3" />
                            {t('archives.inspectorModal.title')}
                        </span>
                        <h3 className="text-lg sm:text-xl font-heading font-bold text-text-heading">
                            {item.title}
                        </h3>
                        <p className="text-xs text-text-caption mt-1">
                            {t('common.type', 'Type:')}{' '}
                            <strong className="text-text-body font-semibold">
                                {t(entityConf.labelKey, entityConf.label)}
                            </strong>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl text-text-caption hover:text-text-heading hover:bg-surface-raised transition-all"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Body */}
                {isInspecting ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-3 text-text-caption">
                        <Loader2 className="w-6 h-6 animate-spin text-secondary" />
                        <span className="text-xs">{t('archives.inspectorModal.checking')}</span>
                    </div>
                ) : inspectError ? (
                    <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs">
                        {inspectError}
                    </div>
                ) : usageDetails && usageDetails.dependencies.length > 0 ? (
                    <div className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                            <div>
                                <span className="font-bold">
                                    {t('archives.inspectorModal.hasDeps', { count: usageDetails.dependencies.length })}
                                </span>{' '}
                                {t('archives.inspectorModal.autoDetachHint', 'References will be automatically detached before permanent deletion to preserve database integrity.')}
                            </div>
                        </div>

                        <div className="border border-border-subtle rounded-xl overflow-hidden divide-y divide-border-subtle">
                            {usageDetails.dependencies.map((dep, idx) => (
                                <div key={idx} className="p-3.5 bg-surface hover:bg-surface-raised transition-all text-xs space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-text-heading text-sm">
                                            {dep.targetName}
                                        </span>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-secondary/15 text-secondary border border-secondary/20">
                                            {dep.targetEntityType}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-text-caption text-[11px]">
                                        <span>
                                            {t('archives.inspectorModal.fieldLabel', 'Field:')} <strong className="text-text-body font-medium">{dep.fieldOrRelation}</strong>
                                        </span>
                                        {dep.locationClue && (
                                            <span>
                                                {t('archives.inspectorModal.locationLabel', 'Location:')} <span className="text-text-body">{dep.locationClue}</span>
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-text-body italic pt-1">
                                        ➜ {dep.actionDescription}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <div>
                            {t('archives.inspectorModal.noDeps')}
                        </div>
                    </div>
                )}

                {/* Modal Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-border-subtle">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-all"
                    >
                        {t('archives.inspectorModal.closeBtn')}
                    </button>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onRestore(item)}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-1.5"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('archives.card.restoreBtn')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onOpenPermanentDelete(item);
                            }}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-xs transition-all flex items-center gap-1.5"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('archives.card.permanentDeleteBtn')}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
