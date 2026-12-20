import React from 'react';
import { Archive, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ArchiveCounts } from '@/types/archive.types';

interface ArchiveHeaderKpisProps {
    counts: ArchiveCounts | null;
}

export const ArchiveHeaderKpis: React.FC<ArchiveHeaderKpisProps> = ({ counts }) => {
    const { t } = useTranslation();

    return (
        <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-subtle shadow-sm relative overflow-hidden">
            <div className="absolute top-0 end-0 p-8 opacity-5 pointer-events-none">
                <Archive className="w-56 h-56 text-primary" />
            </div>
            <div className="relative z-10 max-w-3xl">
                <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-secondary/15 text-secondary border border-secondary/30">
                        <ShieldAlert className="w-3 h-3" />
                        {t('archives.kpis.ownerBadge', 'Platform Governance')}
                    </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-heading font-bold text-text-heading tracking-tight">
                    {t('archives.kpis.headerTitle', 'Global Archives & Recycle Bin')}
                </h2>
                <p className="mt-2 text-sm text-text-body leading-relaxed">
                    {t('archives.kpis.headerSubtitle', 'Centrally manage soft-deleted media, catalog items, variants, and inquiries. Inspect dependency graphs and permanently purge records with safe automatic reference detachment.')}
                </p>
            </div>

            {/* KPI Status Badges */}
            <div className="mt-6 pt-6 border-t border-border-subtle grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                    <div className="text-[11px] font-semibold text-text-caption uppercase tracking-wider">{t('archives.kpis.totalArchived')}</div>
                    <div className="text-xl font-heading font-bold text-text-heading mt-0.5">
                        {counts?.total ?? '—'}
                    </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">{t('archives.kpis.mediaAssets')}</div>
                    <div className="text-xl font-heading font-bold text-emerald-800 dark:text-emerald-300 mt-0.5">
                        {counts?.media ?? '—'}
                    </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                    <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">{t('archives.kpis.catalogItems')}</div>
                    <div className="text-xl font-heading font-bold text-amber-800 dark:text-amber-300 mt-0.5">
                        {counts?.projects ?? '—'}
                    </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                    <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 uppercase tracking-wider">{t('archives.kpis.variants')}</div>
                    <div className="text-xl font-heading font-bold text-purple-800 dark:text-purple-300 mt-0.5">
                        {counts?.units ?? '—'}
                    </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-border-subtle col-span-2 sm:col-span-1">
                    <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">{t('archives.kpis.inquiries')}</div>
                    <div className="text-xl font-heading font-bold text-blue-800 dark:text-blue-300 mt-0.5">
                        {counts?.submissions ?? '—'}
                    </div>
                </div>
            </div>
        </div>
    );
};
