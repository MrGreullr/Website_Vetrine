import React, { useMemo } from 'react';
import { X, Lock, Database, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AuditTrail } from '@/types/audit.types';
import { formatLocalizedDateTime } from '@/utils/formatDate';

interface DataLedgerDetailModalProps {
    entry: AuditTrail | null;
    viewMode: 'business' | 'technical';
    onClose: () => void;
}

function parseJsonSafe(raw?: string): Record<string, unknown> {
    if (!raw) return {};
    try {
        const parsed = JSON.parse(raw);
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
        return {};
    }
}

export const DataLedgerDetailModal: React.FC<DataLedgerDetailModalProps> = ({
    entry,
    viewMode,
    onClose
}) => {
    const { t } = useTranslation();

    const diffRows = useMemo(() => {
        if (!entry) return [];
        const oldObj = parseJsonSafe(entry.oldValues);
        const newObj = parseJsonSafe(entry.newValues);
        const allKeys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));
        return allKeys.map((key) => ({
            field: key,
            oldVal: key in oldObj ? JSON.stringify(oldObj[key]) : '—',
            newVal: key in newObj ? JSON.stringify(newObj[key]) : '—',
            changed: JSON.stringify(oldObj[key]) !== JSON.stringify(newObj[key])
        }));
    }, [entry]);

    if (!entry) return null;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-surface-floating border border-border-subtle rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary border border-secondary/20">
                            <Database className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-heading font-bold text-text-heading">
                                {t('auditLedger.modal.dataTitle', { seq: entry.sequenceNumber ?? '—' })}
                            </h3>
                            <p className="text-xs text-text-caption font-mono">
                                {entry.tableName} • {entry.action} • {formatLocalizedDateTime(entry.timestamp)}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-text-caption hover:text-text-heading hover:bg-state-hover transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption">{t('auditLedger.colEntity')}</div>
                        <div className="font-semibold text-text-heading mt-0.5 truncate">{entry.recordDisplayName || entry.primaryKey || '—'}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption">{t('auditLedger.colActor')}</div>
                        <div className="font-semibold text-text-heading mt-0.5 truncate">{entry.userEmail || entry.userName || t('auditLedger.systemActor')}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption">{t('auditLedger.modal.sourceIp')}</div>
                        <div className="font-mono text-text-heading mt-0.5 truncate">{entry.sourceIp || '—'}</div>
                    </div>
                </div>

                {/* Field Diff Table (Business View) or Raw JSON (Technical View) */}
                {viewMode === 'business' ? (
                    <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-text-caption">
                            {t('auditLedger.modal.fieldDiffTitle')}
                        </h4>
                        {diffRows.length === 0 ? (
                            <p className="text-xs text-text-caption italic p-4 rounded-xl bg-surface border border-border-subtle">
                                {t('auditLedger.noDataEntries')}
                            </p>
                        ) : (
                            <div className="border border-border-subtle rounded-xl overflow-hidden">
                                <table className="w-full text-xs text-start">
                                    <thead className="bg-surface-sunken text-[10px] uppercase tracking-wider text-text-caption border-b border-border-subtle">
                                        <tr>
                                            <th className="py-2.5 px-3">{t('auditLedger.modal.fieldCol')}</th>
                                            <th className="py-2.5 px-3">{t('auditLedger.modal.previousValCol')}</th>
                                            <th className="py-2.5 px-3">{t('auditLedger.modal.newValCol')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border-subtle">
                                        {diffRows.map((row) => (
                                            <tr key={row.field} className={row.changed ? 'bg-amber-500/5' : ''}>
                                                <td className="py-2 px-3 font-mono font-semibold text-text-heading">{row.field}</td>
                                                <td className="py-2 px-3 font-mono text-text-caption break-all max-w-[200px]">{row.oldVal}</td>
                                                <td className="py-2 px-3 font-mono text-text-body break-all max-w-[200px]">
                                                    <span className="inline-flex items-center gap-1">
                                                        {row.changed && <ArrowRight className="w-3 h-3 text-secondary shrink-0 rtl:rotate-180" />}
                                                        {row.newVal}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3 text-xs">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption">
                            {t('auditLedger.modal.rawPayload')}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                                <div className="text-[10px] font-bold text-text-caption mb-1">{t('auditLedger.modal.previousValCol')}</div>
                                <pre className="text-[11px] font-mono text-text-caption overflow-x-auto whitespace-pre-wrap break-all">
                                    {entry.oldValues || '{}'}
                                </pre>
                            </div>
                            <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                                <div className="text-[10px] font-bold text-text-caption mb-1">{t('auditLedger.modal.newValCol')}</div>
                                <pre className="text-[11px] font-mono text-text-body overflow-x-auto whitespace-pre-wrap break-all">
                                    {entry.newValues || '{}'}
                                </pre>
                            </div>
                        </div>
                    </div>
                )}

                {/* Cryptographic Proof */}
                <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400 text-[11px] uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5" />
                        {t('auditLedger.modal.cryptographicProof')}
                    </div>
                    <div className="font-mono text-[11px] text-text-heading break-all bg-surface p-2 rounded-lg border border-border-subtle">
                        {entry.hash || t('auditLedger.unsealed')}
                    </div>
                    <div className="font-mono text-[11px] text-text-caption break-all bg-surface p-2 rounded-lg border border-border-subtle">
                        ← {entry.previousHash || 'GENESIS'}
                    </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-border-subtle">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-colors cursor-pointer"
                    >
                        {t('common.close', 'Close')}
                    </button>
                </div>
            </div>
        </div>
    );
};
