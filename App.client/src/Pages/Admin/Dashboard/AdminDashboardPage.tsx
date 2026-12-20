import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    LayoutDashboard,
    Inbox,
    Building2,
    HardDrive,
    ArrowUpRight,
    Plus,
    Sliders,
    Phone,
    Mail,
    ChevronRight,
    Clock,
    RefreshCw
} from 'lucide-react';
import { useVisitorSubmissionStore } from '@/features/VisitorSubmissions/stores/visitorSubmissionStore';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import type { CatalogItemSummaryDto } from '@/features/catalog/types/catalog.type';
import { MediaService } from '@/features/media/media.service';
import type { MediaStorageStats } from '@/types/media.types';
import { formatBytes } from '../Media/MediaStorageTelemetryCard';
import { formatLocalizedDateTime } from '@/utils/formatDate';

export const AdminDashboardPage: React.FC = () => {
    const { t } = useTranslation();
    const { submissions, totalCount: totalSubmissions, fetchSubmissions, isLoading: loadingSubmissions } = useVisitorSubmissionStore();
    const [projects, setProjects] = useState<CatalogItemSummaryDto[]>([]);
    const [storageStats, setStorageStats] = useState<MediaStorageStats | null>(null);
    const [loadingData, setLoadingData] = useState(true);

    const loadDashboardData = useCallback(async () => {
        try {
            setLoadingData(true);
            const [projsRes, stats] = await Promise.all([
                CatalogService.getAll({ page: 1, pageSize: 100 }).catch(() => ({ items: [] })),
                MediaService.getStorageStats().catch(() => null)
            ]);
            setProjects(projsRes.items || []);
            setStorageStats(stats);
            await fetchSubmissions({ page: 1, pageSize: 6 });
        } catch (err) {
            console.error('Error loading dashboard metrics:', err);
        } finally {
            setLoadingData(false);
        }
    }, [fetchSubmissions]);

    useEffect(() => {
        loadDashboardData();
    }, [loadDashboardData]);

    // Submissions pending count (0 is Pending)
    const pendingCount = submissions.filter(s => s.status === 0).length;

    // Units calculation
    const totalUnitsCount = projects.reduce((acc, p) => acc + (p.totalUnits || 0), 0);

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Greeting */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-serif font-bold text-text-heading flex items-center gap-3">
                        <span className="p-2.5 rounded-2xl bg-secondary/10 text-secondary border border-secondary/20">
                            <LayoutDashboard className="w-6 h-6" />
                        </span>
                        {t('adminPages.dashboard.title')}
                    </h1>
                    <p className="text-sm text-text-caption mt-1">
                        {t('adminPages.dashboard.subtitle')}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={loadDashboardData}
                        disabled={loadingData || loadingSubmissions}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface border border-border/50 text-text-caption hover:text-text-heading transition-colors shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${(loadingData || loadingSubmissions) ? 'animate-spin' : ''}`} />
                        {t('adminPages.dashboard.refresh')}
                    </button>
                    <Link
                        to="/admin/catalog"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider bg-secondary text-surface hover:bg-secondary/90 transition-all shadow-md shadow-secondary/15"
                    >
                        <Plus className="w-4 h-4" />
                        {t('adminPages.dashboard.newItem')}
                    </Link>
                </div>
            </div>

            {/* Top KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Demandes & Inquiries */}
                <Link
                    to="/admin/submissions"
                    className="p-5 rounded-2xl bg-surface-raised border border-border/50 hover:border-secondary/40 shadow-sm transition-all duration-300 group flex flex-col justify-between"
                >
                    <div className="flex items-center justify-between text-text-caption mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                            <Inbox className="w-4 h-4 text-secondary" />
                            {t('adminPages.dashboard.inquiriesCard')}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-text-caption group-hover:text-secondary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <div>
                        <div className="text-3xl font-bold font-mono text-text-heading">
                            {totalSubmissions}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                {t('adminDashboard.pendingCount', { count: pendingCount, defaultValue: `${pendingCount} pending` })}
                            </span>
                            <span className="text-xs text-text-caption">{t('adminDashboard.toProcess', 'to process')}</span>
                        </div>
                    </div>
                </Link>

                {/* 2. Solutions Actives */}
                <Link
                    to="/admin/catalog"
                    className="p-5 rounded-2xl bg-surface-raised border border-border/50 hover:border-secondary/40 shadow-sm transition-all duration-300 group flex flex-col justify-between"
                >
                    <div className="flex items-center justify-between text-text-caption mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-secondary" />
                            {t('adminDashboard.catalogCardTitle', 'Catalog & Solutions')}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-text-caption group-hover:text-secondary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <div>
                        <div className="text-3xl font-bold font-mono text-text-heading">
                            {projects.length}
                        </div>
                        <div className="text-xs text-text-caption mt-2">
                            {t('adminDashboard.catalogCardDesc', 'Active catalog items')}
                        </div>
                    </div>
                </Link>

                {/* 3. Modules & Déclinaisons */}
                <Link
                    to="/admin/catalog"
                    className="p-5 rounded-2xl bg-surface-raised border border-border/50 hover:border-secondary/40 shadow-sm transition-all duration-300 group flex flex-col justify-between"
                >
                    <div className="flex items-center justify-between text-text-caption mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                            <Sliders className="w-4 h-4 text-secondary" />
                            {t('adminDashboard.variantsCardTitle', 'Modules & Variants')}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-text-caption group-hover:text-secondary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <div>
                        <div className="text-3xl font-bold font-mono text-text-heading">
                            {totalUnitsCount}
                        </div>
                        <div className="text-xs text-text-caption mt-2">
                            {t('adminDashboard.variantsCardDesc', 'Configured modular variants')}
                        </div>
                    </div>
                </Link>

                {/* 4. Médiathèque & VPS Host */}
                <Link
                    to="/admin/media"
                    className="p-5 rounded-2xl bg-surface-raised border border-border/50 hover:border-secondary/40 shadow-sm transition-all duration-300 group flex flex-col justify-between"
                >
                    <div className="flex items-center justify-between text-text-caption mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                            <HardDrive className="w-4 h-4 text-secondary" />
                            {t('adminDashboard.mediaCardTitle', 'Media Library & Storage')}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-text-caption group-hover:text-secondary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <div>
                        <div className="text-3xl font-bold font-mono text-text-heading">
                            {storageStats ? formatBytes(storageStats.totalSizeBytes) : '...'}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-secondary/15 text-secondary border border-secondary/30">
                                {t('adminDashboard.filesCount', { count: storageStats?.totalFiles || 0, defaultValue: `${storageStats?.totalFiles || 0} files` })}
                            </span>
                            <span className="text-xs text-text-caption">
                                {t('adminDashboard.quotaUsed', { pct: storageStats?.quotaUsagePercentage || 0, defaultValue: `${storageStats?.quotaUsagePercentage || 0}% of quota` })}
                            </span>
                        </div>
                    </div>
                </Link>
            </div>

            {/* Quick Actions Bar */}
            <div className="p-4 rounded-2xl bg-surface-raised border border-border/40 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-caption font-mono">
                    {t('adminDashboard.quickActionsLabel', 'Quick Actions:')}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                        to="/admin/submissions"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-surface border border-border/50 hover:border-secondary/40 text-text-heading transition-colors"
                    >
                        {t('adminDashboard.triageInquiries', 'Triage Inquiries')}
                    </Link>
                    <Link
                        to="/admin/catalog"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-surface border border-border/50 hover:border-secondary/40 text-text-heading transition-colors"
                    >
                        {t('adminDashboard.manageCatalog', 'Manage Catalog')}
                    </Link>
                    <Link
                        to="/admin/settings"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-surface border border-border/50 hover:border-secondary/40 text-text-heading transition-colors"
                    >
                        {t('adminDashboard.vitrineSeo', 'Vitrine & SEO Content')}
                    </Link>
                    <Link
                        to="/admin/media"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-surface border border-border/50 hover:border-secondary/40 text-text-heading transition-colors"
                    >
                        {t('adminDashboard.mediaTelemetry', 'Media Pipeline & Telemetry')}
                    </Link>
                </div>
            </div>

            {/* Recent Submissions Queue */}
            <div className="bg-surface-raised border border-border/50 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-border/30">
                    <div>
                        <h2 className="font-serif font-bold text-lg text-text-heading flex items-center gap-2">
                            <Clock className="w-5 h-5 text-secondary" />
                            {t('adminDashboard.recentInquiriesTitle', 'Recent Inquiries & Visitor Queue')}
                        </h2>
                        <p className="text-xs text-text-caption">
                            {t('adminDashboard.recentInquiriesDesc', 'Latest forms submitted by prospects on the public showcase')}
                        </p>
                    </div>

                    <Link
                        to="/admin/submissions"
                        className="text-xs font-semibold text-secondary hover:underline underline-offset-4 flex items-center gap-1"
                    >
                        {t('adminDashboard.viewAllHistory', 'View all history')}
                        <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {submissions.length === 0 ? (
                    <div className="p-8 text-center text-text-caption text-sm">
                        {t('submissionsBackoffice.table.emptyTitle')}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-start text-xs">
                            <thead>
                                <tr className="border-b border-border/30 text-text-caption font-semibold uppercase tracking-wider text-[10px]">
                                    <th className="py-3 px-4">{t('submissionsBackoffice.table.receivedAt')}</th>
                                    <th className="py-3 px-4">{t('submissionsBackoffice.table.client')}</th>
                                    <th className="py-3 px-4">{t('submissionsBackoffice.table.type')}</th>
                                    <th className="py-3 px-4">{t('common.contact', 'Contact')}</th>
                                    <th className="py-3 px-4">{t('submissionsBackoffice.table.status')}</th>
                                    <th className="py-3 px-4 text-end">{t('submissionsBackoffice.table.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/20">
                                {submissions.slice(0, 5).map(sub => (
                                    <tr key={sub.id} className="hover:bg-surface/50 transition-colors">
                                        <td className="py-3.5 px-4 font-mono text-text-caption whitespace-nowrap">
                                            {formatLocalizedDateTime(sub.createdAt, {
                                                day: '2-digit',
                                                month: 'short',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </td>
                                        <td className="py-3.5 px-4 font-medium text-text-heading whitespace-nowrap">
                                            {sub.fullName}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-surface border border-border/50 text-text-caption uppercase">
                                                {sub.type === 1 ? 'Visite' : sub.type === 2 ? 'Partenariat' : sub.type === 3 ? 'Recrutement' : 'Général'}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-text-caption whitespace-nowrap">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="flex items-center gap-1 text-[11px]">
                                                    <Mail className="w-3 h-3 text-secondary" />
                                                    {sub.email}
                                                </span>
                                                {sub.phone && (
                                                    <span className="flex items-center gap-1 text-[10px] font-mono">
                                                        <Phone className="w-2.5 h-2.5 opacity-60" />
                                                        {sub.phone}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                sub.status === 3
                                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                                    : sub.status === 1 || sub.status === 2
                                                    ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                                                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                            }`}>
                                                {sub.status === 3 ? 'Traité' : sub.status === 1 ? 'Contacté' : sub.status === 2 ? 'Planifié' : sub.status === 4 ? 'Archivé' : 'En attente'}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-right">
                                            <Link
                                                to="/admin/submissions"
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-secondary hover:bg-secondary/15 transition-colors font-medium text-[11px]"
                                            >
                                                Consulter
                                                <ChevronRight className="w-3 h-3" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboardPage;
