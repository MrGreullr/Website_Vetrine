import React, { useState, useEffect, useCallback } from 'react';
import {
    Search,
    RefreshCw,
    ShieldCheck,
    ShieldAlert,
    Lock,
    Eye,
    Loader2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AuditService } from '@/features/audit/audit.service';
import type { SecurityLedgerEntry, SecurityLedgerFilter } from '@/types/audit.types';
import type { PagedResult } from '@/types/PagedResult.types';
import { formatLocalizedDateTime } from '@/utils/formatDate';
import { AuditPaginationBar } from './AuditPaginationBar';
import { SecurityLedgerDetailModal } from './SecurityLedgerDetailModal';

const EVENT_TYPE_OPTIONS = [
    'LoginSuccess',
    'LoginFailed',
    'TwoFactorEnabled',
    'TwoFactorDisabled',
    'TwoFactorVerified',
    'TwoFactorFailed',
    'PasswordChanged',
    'SessionRevoked',
    'HardwareTokenRegistered',
    'HardwareTokenUnbound',
    'RoleAssigned',
    'PermissionsUpdated',
    'UserCreated',
    'UserDeleted'
];

export const SecurityLedgerSubTab: React.FC<{ refreshTrigger?: number }> = ({ refreshTrigger }) => {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = useState('');
    const [eventType, setEventType] = useState('');
    const [successFilter, setSuccessFilter] = useState<'all' | 'true' | 'false'>('all');
    const [pageIndex, setPageIndex] = useState(1);
    const pageSize = 15;

    const [data, setData] = useState<PagedResult<SecurityLedgerEntry> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedEntry, setSelectedEntry] = useState<SecurityLedgerEntry | null>(null);

    const loadLedger = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const filter: SecurityLedgerFilter = {
                searchTerm: searchTerm.trim() || undefined,
                eventType: eventType || undefined,
                success: successFilter === 'all' ? undefined : successFilter === 'true',
                pageIndex,
                pageSize
            };
            const res = await AuditService.getSecurityLedger(filter);
            setData(res);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : t('common.error', 'Failed to load security ledger.'));
        } finally {
            setLoading(false);
        }
    }, [searchTerm, eventType, successFilter, pageIndex, t]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadLedger();
        }, 250);
        return () => clearTimeout(timer);
    }, [loadLedger, refreshTrigger]);

    const items = data?.items ?? [];

    return (
        <div className="space-y-4">
            {/* Filter Toolbar */}
            <div className="p-4 rounded-2xl bg-surface-raised border border-border-subtle flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <div className="relative flex-1 min-w-[220px]">
                        <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-text-caption" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => { setSearchTerm(e.target.value); setPageIndex(1); }}
                            placeholder={t('auditLedger.searchPlaceholder')}
                            className="w-full h-10 ps-10 pe-4 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading placeholder:text-text-caption focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <select
                        value={eventType}
                        onChange={(e) => { setEventType(e.target.value); setPageIndex(1); }}
                        className="h-10 px-3 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading focus:outline-none focus:border-secondary"
                    >
                        <option value="">{t('auditLedger.allEvents')}</option>
                        {EVENT_TYPE_OPTIONS.map((ev) => (
                            <option key={ev} value={ev}>{ev}</option>
                        ))}
                    </select>

                    <select
                        value={successFilter}
                        onChange={(e) => { setSuccessFilter(e.target.value as 'all' | 'true' | 'false'); setPageIndex(1); }}
                        className="h-10 px-3 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading focus:outline-none focus:border-secondary"
                    >
                        <option value="all">{t('auditLedger.allStatuses')}</option>
                        <option value="true">{t('auditLedger.statusSuccess')}</option>
                        <option value="false">{t('auditLedger.statusFailure')}</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => loadLedger()}
                    disabled={loading}
                    className="h-10 px-4 rounded-xl bg-surface border border-border-subtle hover:bg-state-hover text-xs font-bold text-text-body inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>{t('common.refresh', 'Refresh')}</span>
                </button>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
                    {error}
                </div>
            )}

            {/* Ledger Table */}
            <div className="rounded-2xl bg-surface-raised border border-border-subtle overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start border-collapse">
                        <thead className="bg-surface-sunken/70 border-b border-border-subtle text-[10px] font-bold uppercase tracking-wider text-text-caption">
                            <tr>
                                <th className="py-3.5 px-4">{t('auditLedger.colSeq')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colTimestamp')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colEvent')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colActor')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colOutcome')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colOrigin')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colSeal')}</th>
                                <th className="py-3.5 px-4 text-end">{t('common.actions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className="py-14 text-center text-text-caption">
                                        <Loader2 className="w-6 h-6 animate-spin text-secondary mx-auto mb-2" />
                                        <span>{t('common.loading', 'Loading...')}</span>
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-14 text-center text-text-caption">
                                        {t('auditLedger.noSecurityEntries')}
                                    </td>
                                </tr>
                            ) : (
                                items.map((entry) => (
                                    <tr
                                        key={entry.id}
                                        onClick={() => setSelectedEntry(entry)}
                                        className="hover:bg-state-hover transition-colors cursor-pointer"
                                    >
                                        <td className="py-3 px-4 font-mono font-bold text-text-heading whitespace-nowrap">
                                            #{entry.sequenceNumber}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-text-caption whitespace-nowrap">
                                            {formatLocalizedDateTime(entry.timestamp)}
                                        </td>
                                        <td className="py-3 px-4">
                                            <span className="px-2 py-0.5 rounded-md bg-secondary/10 text-secondary border border-secondary/20 font-mono text-[11px] font-semibold">
                                                {entry.eventType}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 font-medium text-text-heading truncate max-w-[180px]">
                                            {entry.userEmail || t('auditLedger.anonymousActor')}
                                        </td>
                                        <td className="py-3 px-4 whitespace-nowrap">
                                            {entry.success ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                                    <ShieldCheck className="w-3 h-3" />
                                                    {t('auditLedger.statusSuccess')}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-destructive/10 text-destructive border border-destructive/20">
                                                    <ShieldAlert className="w-3 h-3" />
                                                    {t('auditLedger.statusFailure')}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-[11px] text-text-caption whitespace-nowrap">
                                            {entry.sourceIp || '—'}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                                            {entry.hash ? (
                                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                                    <Lock className="w-3 h-3" />
                                                    {entry.hash.slice(0, 12)}…
                                                </span>
                                            ) : (
                                                <span className="text-text-caption">{t('auditLedger.unsealed')}</span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-end whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedEntry(entry);
                                                }}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border-subtle hover:bg-state-hover text-[11px] font-semibold text-text-body cursor-pointer"
                                            >
                                                <Eye className="w-3 h-3 text-secondary" />
                                                <span className="hidden sm:inline">{t('auditLedger.inspectBtn')}</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <AuditPaginationBar
                    pageIndex={data?.page ?? pageIndex}
                    pageSize={data?.pageSize ?? pageSize}
                    totalCount={data?.totalCount ?? 0}
                    totalPages={data?.totalPages ?? 1}
                    onPageChange={setPageIndex}
                />
            </div>

            <SecurityLedgerDetailModal
                entry={selectedEntry}
                onClose={() => setSelectedEntry(null)}
            />
        </div>
    );
};
