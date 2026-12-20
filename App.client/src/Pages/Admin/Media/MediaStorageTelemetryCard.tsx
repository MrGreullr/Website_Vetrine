import React from 'react';
import { useTranslation } from 'react-i18next';
import { HardDrive, Server, FileText, CheckCircle2, AlertTriangle, Layers, Database } from 'lucide-react';
import type { MediaStorageStats } from '@/types/media.types';
import { formatLocalizedNumber } from '@/utils/formatDate';

interface MediaStorageTelemetryCardProps {
    stats: MediaStorageStats | null;
    loading: boolean;
    onRefresh?: () => void;
}

export function formatBytes(bytes: number, decimals: number = 2): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export const MediaStorageTelemetryCard: React.FC<MediaStorageTelemetryCardProps> = ({
    stats,
    loading,
    onRefresh
}) => {
    const { t } = useTranslation();
    if (loading && !stats) {
        return (
            <div className="bg-surface-raised border border-border/40 rounded-2xl p-6 shadow-sm animate-pulse space-y-4">
                <div className="h-6 w-48 bg-muted rounded" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="h-24 bg-muted/60 rounded-xl" />
                    <div className="h-24 bg-muted/60 rounded-xl" />
                    <div className="h-24 bg-muted/60 rounded-xl" />
                </div>
            </div>
        );
    }

    if (!stats) return null;

    const quotaPct = Math.min(100, Math.max(0, stats.quotaUsagePercentage));
    const isQuotaWarning = quotaPct >= 80 && quotaPct < 95;
    const isQuotaDanger = quotaPct >= 95;

    // VPS Disk info
    const vpsTotal = stats.vpsTotalDiskBytes;
    const vpsUsed = stats.vpsUsedDiskBytes;
    const vpsUsedPct = vpsTotal > 0 ? Math.round((vpsUsed / vpsTotal) * 100) : 0;

    return (
        <div className="bg-surface-raised border border-border/50 rounded-2xl p-6 shadow-sm hover:border-secondary/30 transition-all duration-300">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-border/30">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary border border-secondary/20">
                        <HardDrive className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-serif font-bold text-lg text-text-heading">
                            {t('mediaBackoffice.telemetry.title')}
                        </h3>
                        <p className="text-xs text-text-caption">
                            {t('mediaBackoffice.telemetry.subtitle', 'Real-time host disk & active media library telemetry')}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-surface border border-border/60 text-text-heading">
                        <Database className="w-3.5 h-3.5 text-secondary" />
                        {t('mediaBackoffice.telemetry.activeProvider')}: <strong className="text-secondary uppercase">{stats.activeProvider}</strong>
                    </span>
                    {onRefresh && (
                        <button
                            type="button"
                            onClick={onRefresh}
                            className="text-xs text-secondary hover:underline underline-offset-4 px-2 py-1"
                        >
                            {t('mediaBackoffice.toolbar.refreshBtn')}
                        </button>
                    )}
                </div>
            </div>

            {/* Top Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {/* 1. VPS Host Disk Space */}
                <div className="p-4 rounded-xl bg-surface border border-border/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-text-caption mb-2">
                        <span className="text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                            <Server className="w-3.5 h-3.5 text-secondary" />
                            {t('mediaBackoffice.telemetry.hostDisk', 'Host Disk')}
                        </span>
                        <span className="text-xs font-bold font-mono text-text-heading">
                            {vpsTotal > 0 ? `${vpsUsedPct}%` : 'N/A'}
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        <div className="text-xl font-bold font-mono text-text-heading">
                            {vpsTotal > 0 ? formatBytes(vpsUsed) : t('mediaBackoffice.telemetry.isolatedContainer', 'Isolated')}
                            {vpsTotal > 0 && (
                                <span className="text-xs font-normal text-text-caption ms-1">
                                    / {formatBytes(vpsTotal)}
                                </span>
                            )}
                        </div>
                        {vpsTotal > 0 && (
                            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-secondary transition-all duration-500 rounded-full"
                                    style={{ width: `${vpsUsedPct}%` }}
                                />
                            </div>
                        )}
                        <p className="text-[11px] text-text-caption">
                            {vpsTotal > 0 ? `${formatBytes(stats.vpsFreeDiskBytes)} free` : 'Virtual filesystem'}
                        </p>
                    </div>
                </div>

                {/* 2. Media Files Count */}
                <div className="p-4 rounded-xl bg-surface border border-border/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-text-caption mb-2">
                        <span className="text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-secondary" />
                            {t('mediaBackoffice.telemetry.totalAssets')}
                        </span>
                        <span className="text-xs font-bold font-mono text-secondary">
                            {t('common.active', 'Online')}
                        </span>
                    </div>
                    <div className="space-y-1">
                        <div className="text-2xl font-bold font-mono text-text-heading">
                            {formatLocalizedNumber(stats.totalFiles)}
                        </div>
                        <p className="text-[11px] text-text-caption">
                            {t('mediaBackoffice.telemetry.storageUsed')}: <strong className="text-text-heading font-mono">{formatBytes(stats.totalSizeBytes)}</strong>
                        </p>
                    </div>
                </div>

                {/* 3. Storage Quota */}
                <div className="p-4 rounded-xl bg-surface border border-border/40 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-text-caption mb-2">
                        <span className="text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                            {isQuotaDanger ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                            ) : isQuotaWarning ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                            ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                            {t('mediaBackoffice.telemetry.storageUsed')}
                        </span>
                        <span className={`text-xs font-bold font-mono ${
                            isQuotaDanger ? 'text-red-500' : isQuotaWarning ? 'text-amber-500' : 'text-emerald-500'
                        }`}>
                            {quotaPct}%
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        <div className="text-xl font-bold font-mono text-text-heading">
                            {formatBytes(stats.totalSizeBytes)}
                            <span className="text-xs font-normal text-text-caption ms-1">
                                / {formatBytes(stats.quotaBytes)}
                            </span>
                        </div>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                                className={`h-full transition-all duration-500 rounded-full ${
                                    isQuotaDanger ? 'bg-red-500' : isQuotaWarning ? 'bg-amber-500' : 'bg-secondary'
                                }`}
                                style={{ width: `${quotaPct}%` }}
                            />
                        </div>
                        <p className="text-[11px] text-text-caption">
                            {formatBytes(Math.max(0, stats.quotaBytes - stats.totalSizeBytes))}
                        </p>
                    </div>
                </div>
            </div>

            {/* Category Distribution */}
            {stats.categoryBreakdown && Object.keys(stats.categoryBreakdown).length > 0 && (
                <div className="pt-4 border-t border-border/30">
                    <div className="flex items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider text-text-caption">
                        <Layers className="w-3.5 h-3.5 text-secondary" />
                        {t('mediaBackoffice.telemetry.breakdown', 'Distribution by Module')}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {Object.entries(stats.categoryBreakdown).map(([context, item]) => (
                            <div key={context} className="p-3 rounded-lg bg-surface/60 border border-border/30">
                                <div className="text-xs font-bold text-text-heading truncate capitalize">
                                    {context}
                                </div>
                                <div className="flex items-baseline justify-between mt-1">
                                    <span className="text-xs text-text-caption font-mono">
                                        {item.count}
                                    </span>
                                    <span className="text-xs font-bold font-mono text-secondary">
                                        {formatBytes(item.totalSizeBytes)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MediaStorageTelemetryCard;
