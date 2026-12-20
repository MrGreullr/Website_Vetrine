import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, CheckCircle2 } from 'lucide-react';
import { AuditService } from '@/features/audit/audit.service';
import type { AuditFilter, AuditTrail, PurgeAuditsResult } from '@/types/audit.types';
import type { PagedResult } from '@/types/PagedResult.types';
import { AuditFilterForm } from '@/components/audits/AuditFilterForm';
import { AuditTable } from '@/components/audits/AuditTable';
import PermissionGuard from '@/components/guards/PermissionGuard';
import { AuditDetailModal } from '@/components/audits/AuditDetailModal';
import { AuditPurgeModal } from '@/components/audits/AuditPurgeModal';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export interface AuditLogsPageProps {
    embedded?: boolean;
}

const AuditLogsPage: React.FC<AuditLogsPageProps> = ({ embedded = false }) => {
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);
    const canPurge = (user?.roles?.includes('Admin') ?? false) || (user?.permissions?.includes('Permissions.Audits.Delete') ?? false);

    const [tables, setTables] = useState<Record<string, string>>({});

    // Default to last 7 days and 15 items to enforce fast DB index usage
    const defaultFilter = useMemo<AuditFilter>(() => {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return {
            pageNumber: 1,
            pageSize: 15,
            startDate: sevenDaysAgo.toISOString().split('T')[0]
        };
    }, []);

    const [pagedResult, setPagedResult] = useState<PagedResult<AuditTrail> | null>(null);
    const [currentFilter, setCurrentFilter] = useState<AuditFilter>(defaultFilter);

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedAudit, setSelectedAudit] = useState<AuditTrail | null>(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
    const [purgeSuccessMessage, setPurgeSuccessMessage] = useState<string | null>(null);

    const fetchAudits = useCallback(async (filter: AuditFilter) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await AuditService.searchAudits(filter);
            setPagedResult(data);
        } catch (err: unknown) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleSearchSubmit = (formFilter: AuditFilter) => {
        const newFilter = { ...formFilter, pageNumber: 1 };
        setCurrentFilter(newFilter);
        fetchAudits(newFilter);
    };

    const handlePageChange = (newPage: number) => {
        const newFilter = { ...currentFilter, pageNumber: newPage };
        setCurrentFilter(newFilter);
        fetchAudits(newFilter);
    };

    // Parallelized initialization (P2-14 Fix)
    useEffect(() => {
        const initData = async () => {
            setIsLoading(true);
            try {
                const [tablesData, auditsData] = await Promise.all([
                    AuditService.getTables(),
                    AuditService.searchAudits(defaultFilter)
                ]);
                setTables(tablesData);
                setPagedResult(auditsData);
            } catch (err: unknown) {
                setError((err as Error).message);
            } finally {
                setIsLoading(false);
            }
        };
        initData();
    }, [defaultFilter]);

    const handleViewDetails = (audit: AuditTrail) => {
        setSelectedAudit(audit);
        setIsDetailModalOpen(true);
    };

    const handlePurgeSuccess = (result: PurgeAuditsResult) => {
        setPurgeSuccessMessage(result.message);
        fetchAudits(currentFilter);
        setTimeout(() => setPurgeSuccessMessage(null), 8000);
    };

    const content = (
        <div className="space-y-6">
            {/* Action Bar with Purge Button */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card border border-border-subtle rounded-2xl p-4 md:p-5 shadow-sm">
                <div>
                    <h3 className="font-heading font-bold text-base text-text-heading">
                        Registres & Pistes d'Audit
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        Consultation traçable des modifications du système et de l'intégrité de la plateforme.
                    </p>
                </div>
                {canPurge && (
                    <button
                        type="button"
                        onClick={() => setIsPurgeModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-destructive bg-destructive/10 hover:bg-destructive/20 border border-destructive/20 rounded-xl transition-all shadow-sm shrink-0"
                    >
                        <Trash2 className="w-4 h-4" />
                        Purger l'historique (&gt; 1 à 3 mois)
                    </button>
                )}
            </div>

            {purgeSuccessMessage && (
                <div className="p-4 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 rounded-xl border border-emerald-500/20 flex items-center justify-between animate-slide-up">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{purgeSuccessMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setPurgeSuccessMessage(null)}
                        className="text-xs hover:underline text-text-caption font-normal ml-3"
                    >
                        Fermer
                    </button>
                </div>
            )}

            {error && (
                <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-xl border border-destructive/20 flex items-start gap-3 animate-slide-up">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" x2="12" y1="8" y2="12" />
                        <line x1="12" x2="12.01" y1="16" y2="16" />
                    </svg>
                    <span>{error}</span>
                </div>
            )}

            <div className="bg-surface-raised border border-border-subtle rounded-2xl shadow-lg overflow-hidden animate-slide-up" style={{ animationDelay: '0.05s' }}>
                <div className="p-6 border-b border-border-subtle bg-surface-sunken/30">
                    <AuditFilterForm
                        tables={tables}
                        initialFilter={defaultFilter}
                        onSearch={handleSearchSubmit}
                        isLoading={isLoading}
                    />
                </div>

                <AuditTable
                    audits={pagedResult?.items || []}
                    onViewDetails={handleViewDetails}
                    isLoading={isLoading}
                />

                {pagedResult && pagedResult.totalPages > 1 && (
                    <div className="p-4 border-t border-border-subtle bg-surface-sunken flex justify-between items-center">
                        <span className="text-sm text-text-caption">
                            Showing page {pagedResult.page} of {pagedResult.totalPages} ({pagedResult.totalCount} total records)
                        </span>
                        <div className="flex gap-2">
                            <button
                                disabled={!pagedResult.hasPreviousPage || isLoading}
                                onClick={() => handlePageChange(pagedResult.page - 1)}
                                className="px-4 py-2 text-sm font-medium bg-surface-inset border border-border-subtle hover:bg-state-hover rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {t('common.previous', 'Previous')}
                            </button>
                            <button
                                disabled={!pagedResult.hasNextPage || isLoading}
                                onClick={() => handlePageChange(pagedResult.page + 1)}
                                className="px-4 py-2 text-sm font-medium bg-surface-inset border border-border-subtle hover:bg-state-hover rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {t('common.next', 'Next')}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {isDetailModalOpen && selectedAudit && (
                <AuditDetailModal
                    audit={selectedAudit}
                    onClose={() => {
                        setIsDetailModalOpen(false);
                        setSelectedAudit(null);
                    }}
                />
            )}

            {isPurgeModalOpen && (
                <AuditPurgeModal
                    isOpen={isPurgeModalOpen}
                    onClose={() => setIsPurgeModalOpen(false)}
                    onPurgeSuccess={handlePurgeSuccess}
                />
            )}
        </div>
    );

    if (embedded) {
        return content;
    }

    return (
        <PermissionGuard
            requiredPermission="Permissions.Audits.View"
            fallback={<div className="p-6 text-center text-destructive">{t('common.error')}</div>}
        >
            <SeoHelmet meta={seoConfig.auditLogs()} />
            <div className="min-h-screen pt-8 pb-24 sm:pb-32 px-6 md:px-16 max-w-[1600px] mx-auto">
                <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4 animate-slide-up">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 rounded-lg bg-primary-foreground/10 text-text-heading dark:bg-[#e0ddd5] dark:text-primary">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                    <line x1="16" x2="8" y1="13" y2="13" />
                                    <line x1="16" x2="8" y1="17" y2="17" />
                                    <line x1="10" x2="8" y1="9" y2="9" />
                                </svg>
                            </div>
                            <span className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">{t('nav.administration')}</span>
                        </div>
                        <h1 className="text-4xl font-heading font-bold text-text-heading tracking-tight">{t('auditLogs.page.title')}</h1>
                        <p className="text-text-body mt-2 max-w-lg">{t('auditLogs.page.subtitle')}</p>
                    </div>
                </div>
                {content}
            </div>
        </PermissionGuard>
    );
};

export default AuditLogsPage;
