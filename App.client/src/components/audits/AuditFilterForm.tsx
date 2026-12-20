import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuditFilter } from '@/types/audit.types';

interface Props {
    tables: Record<string, string>;
    initialFilter: AuditFilter;
    onSearch: (filter: AuditFilter) => void;
    isLoading: boolean;
}

export const AuditFilterForm: React.FC<Props> = ({ tables, initialFilter, onSearch, isLoading }) => {
    const { t } = useTranslation();

    // Initialize state directly from the prop. No useEffect needed.
    const [filter, setFilter] = useState<AuditFilter>(initialFilter);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilter({
            ...filter,
            [name]: name === 'pageSize' ? Number(value) : value
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSearch(filter);
    };

    const handleReset = () => {
        // Reset to the exact same defaults used on the initial page load
        const resetFilter = {
            pageNumber: 1,
            pageSize: 15,
            startDate: initialFilter.startDate // Preserve the 7-day default to keep queries fast
        };
        setFilter(resetFilter);
        onSearch(resetFilter);
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.page.entityFilter', 'Entity')}</label>
                <div className="relative">
                    <select
                        name="tableName"
                        value={filter.tableName || ''}
                        onChange={handleChange}
                        className="flex h-10 w-40 rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm cursor-pointer appearance-none pr-8"
                    >
                        <option value="">{t('common.all', 'All')}</option>
                        {Object.entries(tables).map(([key, value]) => (
                            <option key={key} value={key}>{value}</option>
                        ))}
                    </select>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </div>
            </div>

            <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.page.actionFilter', 'Action')}</label>
                <div className="relative">
                    <select
                        name="action"
                        value={filter.action || ''}
                        onChange={handleChange}
                        className="flex h-10 w-32 rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm cursor-pointer appearance-none pr-8"
                    >
                        <option value="">{t('common.all', 'All')}</option>
                        <option value="Create">{t('common.create', 'Create')}</option>
                        <option value="Update">{t('common.update', 'Update')}</option>
                        <option value="Delete">{t('common.delete', 'Delete')}</option>
                    </select>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </div>
            </div>

            <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.page.fromDate', 'From')}</label>
                <input
                    type="date"
                    name="startDate"
                    value={filter.startDate || ''}
                    onChange={handleChange}
                    className="flex h-10 w-36 rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                />
            </div>

            <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.page.toDate', 'To')}</label>
                <input
                    type="date"
                    name="endDate"
                    value={filter.endDate || ''}
                    onChange={handleChange}
                    className="flex h-10 w-36 rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                />
            </div>

            <div className="space-y-1.5 flex-1 min-w-[150px]">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">{t('auditLogs.page.userFilter', 'User Search')}</label>
                <div className="relative">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                        type="text"
                        name="userEmail"
                        placeholder={t('auditLogs.page.searchPlaceholder', 'Email or ID')}
                        value={filter.userEmail || ''}
                        onChange={handleChange}
                        className="flex h-10 w-full rounded-lg border border-border bg-surface-inset pl-9 pr-4 py-2 text-sm text-text-body placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-text-caption">Rows</label>
                <div className="relative">
                    <select
                        name="pageSize"
                        value={filter.pageSize || 15}
                        onChange={handleChange}
                        className="flex h-10 w-24 rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm cursor-pointer appearance-none pr-8"
                    >
                        <option value={10}>10</option>
                        <option value={15}>15</option>
                        <option value={30}>30</option>
                        <option value={50}>50</option>
                    </select>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </div>
            </div>

            <div className="flex gap-2">
                <button
                    type="submit"
                    disabled={isLoading}
                    className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider shadow-sm hover:shadow-md flex items-center gap-2 disabled:opacity-60 border border-primary-foreground/20"
                >
                    {isLoading ? (
                        <>
                            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            {t('common.loading', 'Loading')}
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" />
                                <path d="m21 21-4.3-4.3" />
                            </svg>
                            {t('auditLogs.page.applyFilter', 'Filter')}
                        </>
                    )}
                </button>
                <button
                    type="button"
                    onClick={handleReset}
                    disabled={isLoading}
                    className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 12" />
                        <path d="M3 3v9h9" />
                    </svg>
                    {t('auditLogs.page.resetFilter', 'Reset')}
                </button>
            </div>
        </form>
    );
};