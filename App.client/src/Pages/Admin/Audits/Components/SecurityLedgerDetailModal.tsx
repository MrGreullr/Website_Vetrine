import React from 'react';
import { X, ShieldCheck, ShieldAlert, Lock, Terminal, Globe, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SecurityLedgerEntry } from '@/types/audit.types';
import { formatLocalizedDateTime } from '@/utils/formatDate';

interface SecurityLedgerDetailModalProps {
    entry: SecurityLedgerEntry | null;
    onClose: () => void;
}

export const SecurityLedgerDetailModal: React.FC<SecurityLedgerDetailModalProps> = ({ entry, onClose }) => {
    const { t } = useTranslation();

    if (!entry) return null;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-surface-floating border border-border-subtle rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
                    <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl border ${
                            entry.success
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                : 'bg-destructive/10 text-destructive border-destructive/20'
                        }`}>
                            {entry.success ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                        </div>
                        <div>
                            <h3 className="text-lg font-heading font-bold text-text-heading">
                                {t('auditLedger.modal.securityTitle', { seq: entry.sequenceNumber })}
                            </h3>
                            <p className="text-xs text-text-caption font-mono">
                                {entry.eventType} • {formatLocalizedDateTime(entry.timestamp)}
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

                {/* Actor & Telemetry */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-surface border border-border-subtle space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-secondary" />
                            {t('auditLedger.colActor')}
                        </div>
                        <div className="font-semibold text-text-heading break-all">
                            {entry.userEmail || t('auditLedger.anonymousActor')}
                        </div>
                        {entry.userId && (
                            <div className="text-[10px] font-mono text-text-caption truncate">{entry.userId}</div>
                        )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface border border-border-subtle space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-secondary" />
                            {t('auditLedger.modal.sourceIp')}
                        </div>
                        <div className="font-mono font-semibold text-text-heading">
                            {entry.sourceIp || '—'}
                        </div>
                        <div className="text-[10px] font-mono text-text-caption truncate">
                            {entry.requestPath || entry.endpointName || '—'}
                        </div>
                    </div>
                </div>

                {/* Details */}
                {entry.details && (
                    <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption">
                            {t('auditLedger.modal.eventDetails')}
                        </div>
                        <p className="text-xs text-text-body leading-relaxed break-words">
                            {entry.details}
                        </p>
                    </div>
                )}

                {/* User-Agent & Correlation */}
                {(entry.userAgent || entry.correlationId) && (
                    <div className="p-4 rounded-xl bg-surface border border-border-subtle space-y-2 text-xs">
                        {entry.correlationId && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-text-caption font-semibold">{t('auditLedger.modal.correlationId')}:</span>
                                <span className="font-mono text-[11px] text-text-heading">{entry.correlationId}</span>
                            </div>
                        )}
                        {entry.userAgent && (
                            <div className="space-y-1">
                                <span className="text-text-caption font-semibold flex items-center gap-1.5">
                                    <Terminal className="w-3.5 h-3.5" />
                                    {t('auditLedger.modal.userAgent')}
                                </span>
                                <p className="font-mono text-[10px] text-text-caption break-all bg-surface-sunken p-2 rounded-lg">
                                    {entry.userAgent}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Cryptographic SHA-256 Proof */}
                <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400 text-[11px] uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5" />
                        {t('auditLedger.modal.cryptographicProof')}
                    </div>
                    <div className="space-y-1">
                        <div className="text-[10px] text-text-caption font-semibold">{t('auditLedger.modal.currentHash')}</div>
                        <div className="font-mono text-[11px] text-text-heading break-all bg-surface p-2 rounded-lg border border-border-subtle">
                            {entry.hash || t('auditLedger.unsealed')}
                        </div>
                    </div>
                    <div className="space-y-1">
                        <div className="text-[10px] text-text-caption font-semibold">{t('auditLedger.modal.previousHash')}</div>
                        <div className="font-mono text-[11px] text-text-caption break-all bg-surface p-2 rounded-lg border border-border-subtle">
                            {entry.previousHash || 'GENESIS'}
                        </div>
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
