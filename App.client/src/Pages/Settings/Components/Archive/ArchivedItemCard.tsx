import React from 'react';
import { Eye, RotateCcw, Trash2, Loader2, AlertTriangle, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ArchivedItem } from '@/types/archive.types';
import { getEntityConfig } from './archiveUtils';
import { formatLocalizedDate, formatLocalizedDateTime } from '@/utils/formatDate';

interface ArchivedItemCardProps {
    item: ArchivedItem;
    isRestoring: boolean;
    onInspect: (item: ArchivedItem) => void;
    onRestore: (item: ArchivedItem) => void;
    onPermanentDelete: (item: ArchivedItem) => void;
}

export const ArchivedItemCard: React.FC<ArchivedItemCardProps> = ({
    item,
    isRestoring,
    onInspect,
    onRestore,
    onPermanentDelete
}) => {
    const { t } = useTranslation();
    const entityConf = getEntityConfig(item.entityType);
    const EntityIcon = entityConf.icon;
    const entityLabel = t(entityConf.labelKey, entityConf.label);

    return (
        <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border-subtle hover:border-secondary/40 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left Side: Preview Thumbnail & Information */}
            <div className="flex items-start gap-4 min-w-0 flex-1">
                {/* Thumbnail / Icon Container */}
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-surface-raised border border-border-subtle overflow-hidden shrink-0 flex items-center justify-center relative">
                    {item.thumbnailUrl ? (
                        <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                            }}
                        />
                    ) : (
                        <EntityIcon className="w-6 h-6 text-text-caption" />
                    )}
                    <div
                        className={`absolute top-1 start-1 w-2 h-2 rounded-full ${entityConf.indicatorColor}`}
                        title={entityLabel}
                    />
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${entityConf.badgeStyle}`}
                        >
                            {entityLabel}
                        </span>

                        {item.dependenciesCount > 0 ? (
                            <button
                                type="button"
                                onClick={() => onInspect(item)}
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition-all flex items-center gap-1"
                            >
                                <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                <span>{t('archives.card.activeLinks', '{{count}} active reference(s)', { count: item.dependenciesCount })}</span>
                            </button>
                        ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-muted text-text-caption border border-border-subtle flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>{t('archives.card.noDeps', 'No dependencies')}</span>
                            </span>
                        )}
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-text-heading truncate">
                        {item.title}
                    </h4>

                    {item.subtitle && (
                        <p className="text-xs text-text-caption truncate mt-0.5">
                            {item.subtitle}
                        </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[11px] text-text-caption">
                        {item.deletedAt && (
                            <span>
                                {t('archives.card.deletedAt', {
                                    date: formatLocalizedDateTime(item.deletedAt, {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })
                                })}
                            </span>
                        )}
                        <span>
                            {t('archives.card.createdAt', 'Created:')}{' '}
                            <span className="text-text-body">
                                {formatLocalizedDate(item.createdAt, {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                })}
                            </span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Right Side: Actions */}
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                    type="button"
                    onClick={() => onInspect(item)}
                    title={t('archives.card.inspectDeps')}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-surface-raised hover:bg-state-hover border border-border-subtle text-text-body transition-all flex items-center gap-1.5"
                >
                    <Eye className="w-3.5 h-3.5 text-secondary" />
                    <span className="hidden md:inline">{t('archives.card.inspectDeps')}</span>
                </button>

                <button
                    type="button"
                    disabled={isRestoring}
                    onClick={() => onRestore(item)}
                    title={t('archives.card.restoreBtn')}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                    {isRestoring ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    <span>{isRestoring ? t('archives.card.restoring') : t('archives.card.restoreBtn')}</span>
                </button>

                <button
                    type="button"
                    onClick={() => onPermanentDelete(item)}
                    title={t('archives.card.permanentDeleteBtn')}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-all flex items-center gap-1.5"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{t('archives.card.permanentDeleteBtn')}</span>
                </button>
            </div>
        </div>
    );
};
