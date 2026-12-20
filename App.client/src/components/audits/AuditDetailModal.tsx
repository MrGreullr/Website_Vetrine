import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuditTrail } from '@/types/audit.types';

import { getLocalizedAuditType } from '@/utils/enumLocalization';

interface Props {
    audit: AuditTrail;
    onClose: () => void;
}

/** Safely parse a JSON string. Returns the provided fallback on any failure. */
function safeJsonParse<T>(json: string | undefined, fallback: T): T {
    if (!json) return fallback;
    try {
        const parsed = JSON.parse(json);
        if (parsed && typeof parsed === 'object') return parsed;
        return fallback;
    } catch {
        return fallback;
    }
}

export const AuditDetailModal: React.FC<Props> = ({ audit, onClose }) => {
    const { t } = useTranslation();

    // Parse values safely — corrupted payloads won't crash the modal
    const oldVals = useMemo(() => safeJsonParse<Record<string, unknown>>(audit.oldValues, {}), [audit.oldValues]);
    const newVals = useMemo(() => safeJsonParse<Record<string, unknown>>(audit.newValues, {}), [audit.newValues]);

    const allKeys = useMemo(
        () => Array.from(new Set([...Object.keys(oldVals), ...Object.keys(newVals)])),
        [oldVals, newVals]
    );

    const changedKeys = useMemo(
        () => allKeys.filter(key => JSON.stringify(oldVals[key]) !== JSON.stringify(newVals[key])),
        [allKeys, oldVals, newVals]
    );

    // Helper to safely format boolean, null, or object values for display
    const formatValue = (val: unknown) => {
        if (val === null || val === undefined) return '-';
        if (typeof val === 'boolean') return val ? 'True' : 'False';
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val);
    };

    const hasParseError = (!audit.oldValues && !audit.newValues)
        ? false
        : (Object.keys(oldVals).length === 0 && Object.keys(newVals).length === 0 && (audit.oldValues || audit.newValues));

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-surface-floating border border-border-subtle w-full max-w-3xl rounded-2xl shadow-xl overflow-hidden animate-modal-in flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-border-subtle bg-surface-raised/50">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-1.5 rounded-md bg-[#e0ddd5] text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <line x1="16" x2="8" y1="13" y2="13" />
                                <line x1="16" x2="8" y1="17" y2="17" />
                                <line x1="10" x2="8" y1="9" y2="9" />
                            </svg>
                        </div>
                        <h3 className="text-xl font-heading font-bold text-text-heading">{t('auditLogs.detailModal.title')}</h3>
                    </div>
                    <p className="text-sm text-text-caption mt-1">
                        {audit.tableName} — {getLocalizedAuditType(audit.action, t)} ({audit.userName})
                    </p>
                </div>

                <div className="p-6 space-y-6 overflow-y-auto flex-1">
                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.detailModal.timestamp')}</span>
                            <div className="text-sm font-semibold text-text-heading">{new Date(audit.timestamp).toLocaleString()}</div>
                        </div>
                        <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.detailModal.entityType')}</span>
                            <div className="text-sm font-semibold text-text-heading">{audit.tableName}</div>
                        </div>
                        <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">Entity ID</span>
                            <div className="text-sm font-semibold text-text-heading font-mono break-all">{audit.primaryKey ?? '-'}</div>
                        </div>
                        <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.detailModal.entityId')}</span>
                            <div className="text-sm font-semibold text-text-heading">{audit.recordDisplayName}</div>
                        </div>
                        {audit.correlationId && (
                            <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">Correlation ID</span>
                                <div className="text-sm font-semibold text-text-heading font-mono break-all">{audit.correlationId}</div>
                            </div>
                        )}
                        {audit.requestPath && (
                            <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">Request Path</span>
                                <div className="text-sm font-semibold text-text-heading font-mono">{audit.requestPath}</div>
                            </div>
                        )}
                        {audit.sourceIp && (
                            <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">Source IP</span>
                                <div className="text-sm font-semibold text-text-heading font-mono">{audit.sourceIp}</div>
                            </div>
                        )}
                        {audit.userAgent && (
                            <div className="space-y-1.5 p-4 rounded-xl border border-border-subtle bg-surface">
                                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">User Agent</span>
                                <div className="text-sm font-semibold text-text-heading line-clamp-2">{audit.userAgent}</div>
                            </div>
                        )}
                    </div>

                    {/* Changes Diff Table */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-text-caption">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                            </svg>
                            <h4 className="text-[11px] font-bold uppercase tracking-[0.15em]">{t('auditLogs.detailModal.newValues')}</h4>
                        </div>

                        {hasParseError ? (
                            <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-xl border border-destructive/20 flex items-start gap-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" x2="12" y1="8" y2="12" />
                                    <line x1="12" x2="12.01" y1="16" y2="16" />
                                </svg>
                                <span>The audit payload could not be parsed. The record may be corrupted or in an unsupported format.</span>
                            </div>
                        ) : changedKeys.length > 0 ? (
                            <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface-sunken">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-surface-raised/50 border-b border-border-subtle text-text-caption uppercase text-[11px] font-bold tracking-wider">
                                            <tr>
                                                <th className="px-4 py-3 font-heading w-1/3">Property</th>
                                                <th className="px-4 py-3 font-heading w-1/3">{t('auditLogs.detailModal.oldValues')}</th>
                                                <th className="px-4 py-3 font-heading w-1/3">{t('auditLogs.detailModal.newValues')}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border-subtle">
                                            {changedKeys.map(key => (
                                                <tr key={key} className="hover:bg-state-hover transition-colors">
                                                    <td className="px-4 py-3 font-medium text-text-heading">{key}</td>
                                                    <td className="px-4 py-3 text-destructive/80 line-through">
                                                        {formatValue(oldVals[key])}
                                                    </td>
                                                    <td className="px-4 py-3 text-success font-medium">
                                                        {formatValue(newVals[key])}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="p-8 text-center text-text-caption bg-surface-sunken rounded-xl border border-border-subtle">
                                <p>No property changes were recorded for this action.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-6 bg-surface-raised/50 border-t border-border-subtle flex justify-end shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle"
                    >
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
};
