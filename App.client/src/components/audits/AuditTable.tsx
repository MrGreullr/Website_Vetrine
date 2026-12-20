import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { AuditTrail } from '@/types/audit.types';

import { getLocalizedAuditType } from '@/utils/enumLocalization';

interface Props {
    audits: AuditTrail[];
    onViewDetails: (audit: AuditTrail) => void;
    isLoading: boolean;
}

const getActionBadge = (action: string, t: TFunction) => {
    const localized = getLocalizedAuditType(action, t);
    switch (action) {
        case 'Create':
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-full bg-success/10 text-success border border-success/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    {localized}
                </span>
            );
        case 'Delete':
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-full bg-destructive/10 text-destructive border border-destructive/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-destructive" />
                    {localized}
                </span>
            );
        case 'Update':
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-full bg-primary-foreground/10 text-text-heading border border-primary-foreground/10 dark:bg-[#e0ddd5] dark:text-primary dark:border-primary/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground dark:bg-primary" />
                    {localized}
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-full bg-surface-inset text-text-body border border-border-subtle">
                    {localized}
                </span>
            );
    }
};

export const AuditTable: React.FC<Props> = ({ audits, onViewDetails, isLoading }) => {
    const { t } = useTranslation();

    if (isLoading) {
        return (
            <div className="px-6 py-16 text-center text-muted-foreground">
                <div className="flex flex-col items-center justify-center gap-3">
                    <svg className="animate-spin h-6 w-6 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span className="text-sm">{t('common.loading')}</span>
                </div>
            </div>
        );
    }

    if (!audits.length) {
        return (
            <div className="px-6 py-16 text-center text-muted-foreground">
                <div className="flex flex-col items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-border-strong">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" x2="8" y1="13" y2="13" />
                        <line x1="16" x2="8" y1="17" y2="17" />
                        <line x1="10" x2="8" y1="9" y2="9" />
                    </svg>
                    <span>{t('auditLogs.table.noLogsFound', 'Aucun journal trouvé')}</span>
                </div>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="bg-surface-sunken/40 text-text-caption uppercase text-[11px] font-bold tracking-wider border-b border-border-subtle">
                    <tr>
                        <th className="px-6 py-4 font-heading">{t('auditLogs.table.timestamp')}</th>
                        <th className="px-6 py-4 font-heading">{t('auditLogs.table.user')}</th>
                        <th className="px-6 py-4 font-heading">{t('auditLogs.table.action')}</th>
                        <th className="px-6 py-4 font-heading">{t('auditLogs.table.entity')}</th>
                        <th className="px-6 py-4 font-heading">{t('auditLogs.table.entityId')}</th>
                        <th className="px-6 py-4 text-right font-heading">{t('auditLogs.table.actions')}</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                    {audits.map((audit) => (
                        <tr key={audit.id} className="hover:bg-state-hover transition-colors duration-150 group">
                            <td className="px-6 py-4">
                                <div className="text-sm font-semibold text-text-heading">
                                    {new Date(audit.timestamp).toLocaleDateString()}
                                </div>
                                <div className="text-xs text-text-caption">
                                    {new Date(audit.timestamp).toLocaleTimeString()}
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-surface-sunken border border-border-subtle flex items-center justify-center text-xs font-bold text-text-caption shrink-0">
                                        {audit.userName?.[0]?.toUpperCase() || '?'}
                                    </div>
                                    <div>
                                        <div className="font-semibold text-text-heading text-sm">{audit.userName}</div>
                                        <div className="text-text-caption text-xs">{audit.userEmail}</div>
                                    </div>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                {getActionBadge(audit.action, t)}
                            </td>
                            <td className="px-6 py-4">
                                <span className="text-sm font-medium text-text-heading">{audit.tableName}</span>
                            </td>
                            <td className="px-6 py-4">
                                <span className="text-sm text-text-body">{audit.recordDisplayName}</span>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <button
                                    onClick={() => onViewDetails(audit)}
                                    className="px-3 py-1.5 text-xs font-medium bg-surface-inset text-text-body hover:bg-state-active rounded-md transition-colors border border-border-subtle flex items-center gap-1.5 ml-auto"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                        <polyline points="14 2 14 8 20 8" />
                                        <line x1="16" x2="8" y1="13" y2="13" />
                                        <line x1="16" x2="8" y1="17" y2="17" />
                                        <line x1="10" x2="8" y1="9" y2="9" />
                                    </svg>
                                    {t('auditLogs.table.viewDetails')}
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};