import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SlidersHorizontal, Image as ImageIcon } from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import type { MediaStorageStats } from '@/types/media.types';
import { MediaStorageTelemetryCard } from './MediaStorageTelemetryCard';
import { MediaPipelineConfigPanel } from './MediaPipelineConfigPanel';
import { MediaLibrary } from '@/Pages/Settings/Components/MediaLibrary';

export const AdminMediaBackofficePage: React.FC = () => {
    const { t } = useTranslation();
    const [stats, setStats] = useState<MediaStorageStats | null>(null);
    const [loadingStats, setLoadingStats] = useState(true);
    const [showConfig, setShowConfig] = useState(false);

    const loadStats = useCallback(async () => {
        try {
            setLoadingStats(true);
            const data = await MediaService.getStorageStats();
            setStats(data);
        } catch (err) {
            console.error('Failed to load storage telemetry:', err);
        } finally {
            setLoadingStats(false);
        }
    }, []);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-serif font-bold text-text-heading flex items-center gap-3">
                        <span className="p-2.5 rounded-2xl bg-secondary/10 text-secondary border border-secondary/20">
                            <ImageIcon className="w-6 h-6" />
                        </span>
                        {t('adminPages.media.title')}
                    </h1>
                    <p className="text-sm text-text-caption mt-1">
                        {t('adminPages.media.subtitle')}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setShowConfig(prev => !prev)}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all border shadow-sm ${
                            showConfig 
                                ? 'bg-secondary text-surface border-secondary' 
                                : 'bg-surface-raised text-text-heading border-border/50 hover:border-secondary/40'
                        }`}
                    >
                        <SlidersHorizontal className="w-4 h-4" />
                        {showConfig ? t('adminPages.media.hideConfig') : t('adminPages.media.pipelineSettings')}
                    </button>
                </div>
            </div>

            {/* Live Storage Telemetry Card */}
            <MediaStorageTelemetryCard 
                stats={stats} 
                loading={loadingStats} 
                onRefresh={loadStats} 
            />

            {/* Optional Collapsible Pipeline Config */}
            {showConfig && (
                <div className="animate-fadeIn">
                    <MediaPipelineConfigPanel onConfigSaved={loadStats} />
                </div>
            )}

            {/* Media Library View */}
            <div className="bg-surface-raised border border-border/40 rounded-2xl p-4 sm:p-6 shadow-sm">
                <MediaLibrary />
            </div>
        </div>
    );
};

export default AdminMediaBackofficePage;
