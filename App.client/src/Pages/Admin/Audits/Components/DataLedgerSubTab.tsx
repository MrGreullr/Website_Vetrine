import React, { useState, useEffect, useCallback } from 'react';
import {
    Search,
    RefreshCw,
    Lock,
    Eye,
    Loader2,
    Code2,
    Briefcase
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AuditService } from '@/features/audit/audit.service';
import type { AuditFilter, AuditTrail } from '@/types/audit.types';
import type { PagedResult } from '@/types/PagedResult.types';
import { formatLocalizedDateTime } from '@/utils/formatDate';
import { AuditPaginationBar } from './AuditPaginationBar';
import { DataLedgerDetailModal } from './DataLedgerDetailModal';

export const DataLedgerSubTab: React.FC<{ refreshTrigger?: number }> = ({ refreshTrigger }) => {
    const { t } = useTranslation();
    const [tables, setTables] = useState<Record<string, string>>({});
    const [tableName, setTableName] = useState('');
    const [action, setAction] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [pageNumber, setPageNumber] = useState(1);
    const pageSize = 15;

    const [viewMode, setViewMode] = useState<'business' | 'technical'>('business');
    const [data, setData] = useState<PagedResult<AuditTrail> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedEntry, setSelectedEntry] = useState<AuditTrail | null>(null);

    useEffect(() => {
        AuditService.getTables().then(setTables).catch(() => {});
    }, []);

    const loadAudits = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const filter: AuditFilter = {
                tableName: tableName || undefined,
                action: action || undefined,
                userEmail: userEmail.trim() || undefined,
                pageNumber,
                pageSize
            };
            const res = await AuditService.searchAudits(filter);
            setData(res);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : t('common.error', 'Failed to load data audit trail.'));
        } finally {
            setLoading(false);
        }
    }, [tableName, action, userEmail, pageNumber, t]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadAudits();
        }, 250);
        return () => clearTimeout(timer);
    }, [loadAudits, refreshTrigger]);

    const items = data?.items ?? [];

    return (
        <div className="space-y-4">
            {/* Filter & View Mode Toolbar */}
            <div className="p-4 rounded-2xl bg-surface-raised border border-border-subtle flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-text-caption" />
                        <input
                            type="text"
                            value={userEmail}
                            onChange={(e) => { setUserEmail(e.target.value); setPageNumber(1); }}
                            placeholder={t('auditLedger.searchPlaceholder')}
                            className="w-full h-10 ps-10 pe-4 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading placeholder:text-text-caption focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <select
                        value={tableName}
                        onChange={(e) => { setTableName(e.target.value); setPageNumber(1); }}
                        className="h-10 px-3 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading focus:outline-none focus:border-secondary"
                    >
                        <option value="">{t('auditLedger.allTables')}</option>
                        {Object.entries(tables).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                        ))}
                    </select>

                    <select
                        value={action}
                        onChange={(e) => { setAction(e.target.value); setPageNumber(1); }}
                        className="h-10 px-3 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading focus:outline-none focus:border-secondary"
                    >
                        <option value="">{t('auditLedger.allActions')}</option>
                        <option value="Create">{t('auditLedger.actionCreate', 'Create')}</option>
                        <option value="Update">{t('auditLedger.actionUpdate', 'Update')}</option>
                        <option value="Delete">{t('auditLedger.actionDelete', 'Delete')}</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <div className="inline-flex p-1 rounded-xl bg-surface border border-border-subtle text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setViewMode('business')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                viewMode === 'business'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-text-caption hover:text-text-heading'
                            }`}
                        >
                            <Briefcase className="w-3.5 h-3.5" />
                            <span>{t('auditLedger.businessView')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('technical')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                viewMode === 'technical'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-text-caption hover:text-text-heading'
                            }`}
                        >
                            <Code2 className="w-3.5 h-3.5" />
                            <span>{t('auditLedger.technicalView')}</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadAudits()}
                        disabled={loading}
                        className="h-10 px-4 rounded-xl bg-surface border border-border-subtle hover:bg-state-hover text-xs font-bold text-text-body inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">{t('common.refresh', 'Refresh')}</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
                    {error}
                </div>
            )}

            {/* Data Trail Table */}
            <div className="rounded-2xl bg-surface-raised border border-border-subtle overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start border-collapse">
                        <thead className="bg-surface-sunken/70 border-b border-border-subtle text-[10px] font-bold uppercase tracking-wider text-text-caption">
                            <tr>
                                <th className="py-3.5 px-4">{t('auditLedger.colSeq')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colTimestamp')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colEntity')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colSummary')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colActor')}</th>
                                <th className="py-3.5 px-4">{t('auditLedger.colSeal')}</th>
                                <th className="py-3.5 px-4 text-end">{t('common.actions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="py-14 text-center text-text-caption">
                                        <Loader2 className="w-6 h-6 animate-spin text-secondary mx-auto mb-2" />
                                        <span>{t('common.loading', 'Loading...')}</span>
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-14 text-center text-text-caption">
                                        {t('auditLedger.noDataEntries')}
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
                                            #{entry.sequenceNumber ?? '—'}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-text-caption whitespace-nowrap">
                                            {formatLocalizedDateTime(entry.timestamp)}
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="font-semibold text-text-heading">{entry.tableName}</div>
                                            <div className="text-[10px] text-text-caption truncate max-w-[180px]">
                                                {entry.recordDisplayName || entry.primaryKey}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4">
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                entry.action === 'Delete'
                                                    ? 'bg-destructive/10 text-destructive border border-destructive/20'
                                                    : entry.action === 'Create'
                                                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                                                        : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                                            }`}>
                                                {entry.action === 'Create'
                                                    ? t('auditLedger.actionCreate', 'Create')
                                                    : entry.action === 'Update'
                                                        ? t('auditLedger.actionUpdate', 'Update')
                                                        : entry.action === 'Delete'
                                                            ? t('auditLedger.actionDelete', 'Delete')
                                                            : entry.action}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-text-heading truncate max-w-[160px]">
                                            {entry.userEmail || entry.userName || t('auditLedger.systemActor')}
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
                    pageIndex={data?.page ?? pageNumber}
                    pageSize={data?.pageSize ?? pageSize}
                    totalCount={data?.totalCount ?? 0}
                    totalPages={data?.totalPages ?? 1}
                    onPageChange={setPageNumber}
                />
            </div>

            <DataLedgerDetailModal
                entry={selectedEntry}
                viewMode={viewMode}
                onClose={() => setSelectedEntry(null)}
            />
        </div>
    );
};
