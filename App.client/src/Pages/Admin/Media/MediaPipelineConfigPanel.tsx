import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Sliders, Check, RefreshCw, AlertCircle, Sparkles, Zap } from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import type { MediaConfig } from '@/types/media.types';

const PIPELINE_PRESETS = [
    {
        id: 'lighthouse100',
        labelKey: 'mediaBackoffice.pipeline.presets.lighthouseTitle',
        descKey: 'mediaBackoffice.pipeline.presets.lighthouseDesc',
        fallbackTitle: 'Lighthouse 100/100 (Default)',
        fallbackDesc: 'WebP Q=78 • 1600×1200 • Optimal mobile & desktop CWV',
        compressImages: true,
        imageQuality: 78,
        imageMaxWidth: 1600,
        imageMaxHeight: 1200
    },
    {
        id: 'balanced',
        labelKey: 'mediaBackoffice.pipeline.presets.balancedTitle',
        descKey: 'mediaBackoffice.pipeline.presets.balancedDesc',
        fallbackTitle: 'Editorial Balanced',
        fallbackDesc: 'WebP Q=85 • 1920×1080 • Crisp full-HD showcase',
        compressImages: true,
        imageQuality: 85,
        imageMaxWidth: 1920,
        imageMaxHeight: 1080
    },
    {
        id: 'archive',
        labelKey: 'mediaBackoffice.pipeline.presets.archiveTitle',
        descKey: 'mediaBackoffice.pipeline.presets.archiveDesc',
        fallbackTitle: 'High-Res Archive',
        fallbackDesc: 'WebP Q=94 • 2560×1440 • Maximum visual fidelity',
        compressImages: true,
        imageQuality: 94,
        imageMaxWidth: 2560,
        imageMaxHeight: 1440
    }
] as const;

interface MediaPipelineConfigPanelProps {
    onConfigSaved?: () => void;
}

export const MediaPipelineConfigPanel: React.FC<MediaPipelineConfigPanelProps> = ({
    onConfigSaved
}) => {
    const { t } = useTranslation();
    const [config, setConfig] = useState<MediaConfig>({
        compressImages: true,
        imageQuality: 78,
        imageMaxWidth: 1600,
        imageMaxHeight: 1200,
        maxUploadSizeBytes: 52428800, // 50MB
        storageQuotaBytes: 10737418240 // 10GB
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const loadConfig = async () => {
        try {
            setLoading(true);
            const data = await MediaService.getMediaConfig();
            setConfig(data);
        } catch {
            setFeedback({
                type: 'error',
                message: t('mediaBackoffice.messages.loadError')
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadConfig();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            setFeedback(null);
            await MediaService.updateMediaConfig(config);
            setFeedback({
                type: 'success',
                message: t('mediaBackoffice.pipeline.savedSuccess')
            });
            onConfigSaved?.();
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
                || t('common.error', 'Failed to save configuration.');
            setFeedback({ type: 'error', message: msg });
        } finally {
            setSaving(false);
        }
    };

    const maxUploadMb = Math.round(config.maxUploadSizeBytes / (1024 * 1024));
    const storageQuotaGb = Math.round(config.storageQuotaBytes / (1024 * 1024 * 1024));

    if (loading) {
        return (
            <div className="bg-surface-raised border border-border/40 rounded-2xl p-6 shadow-sm animate-pulse space-y-4">
                <div className="h-6 w-48 bg-muted rounded" />
                <div className="h-32 bg-muted/50 rounded-xl" />
            </div>
        );
    }

    return (
        <div className="bg-surface-raised border border-border/50 rounded-2xl p-6 shadow-sm hover:border-secondary/30 transition-all duration-300">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border/30">
                <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary border border-secondary/20">
                    <Sliders className="w-5 h-5" />
                </div>
                <div>
                    <h3 className="font-serif font-bold text-lg text-text-heading flex items-center gap-2">
                        {t('mediaBackoffice.pipeline.title')}
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary/15 text-secondary uppercase tracking-widest">
                            Live
                        </span>
                    </h3>
                    <p className="text-xs text-text-caption">
                        {t('mediaBackoffice.pipeline.subtitle')}
                    </p>
                </div>
            </div>

            {feedback && (
                <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm ${
                    feedback.type === 'success' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                    {feedback.type === 'success' ? (
                        <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                    ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                    )}
                    <span>{feedback.message}</span>
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                {/* 0. Performance Presets */}
                <div className="space-y-2.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-text-caption flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-secondary" />
                        <span>{t('mediaBackoffice.pipeline.presets.sectionTitle', 'Performance Compression Profiles')}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {PIPELINE_PRESETS.map((preset) => {
                            const isActive =
                                config.compressImages === preset.compressImages &&
                                config.imageQuality === preset.imageQuality &&
                                config.imageMaxWidth === preset.imageMaxWidth &&
                                config.imageMaxHeight === preset.imageMaxHeight;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() =>
                                        setConfig((prev) => ({
                                            ...prev,
                                            compressImages: preset.compressImages,
                                            imageQuality: preset.imageQuality,
                                            imageMaxWidth: preset.imageMaxWidth,
                                            imageMaxHeight: preset.imageMaxHeight
                                        }))
                                    }
                                    className={`p-3.5 rounded-xl border text-start transition-all cursor-pointer ${
                                        isActive
                                            ? 'bg-secondary/10 border-secondary text-text-heading shadow-xs'
                                            : 'bg-surface border-border/40 hover:border-secondary/40 text-text-body'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-text-heading">
                                            {t(preset.labelKey, preset.fallbackTitle)}
                                        </span>
                                        {isActive && (
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-secondary text-surface">
                                                {t('common.active', 'Active')}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-text-caption mt-1">
                                        {t(preset.descKey, preset.fallbackDesc)}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* 1. Compression Toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border/40">
                    <div>
                        <div className="font-medium text-sm text-text-heading flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-secondary" />
                            {t('mediaBackoffice.pipeline.autoWebp')}
                        </div>
                        <p className="text-xs text-text-caption mt-0.5">
                            {t('mediaBackoffice.pipeline.subtitle')}
                        </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={config.compressImages}
                            onChange={(e) => setConfig({ ...config, compressImages: e.target.checked })}
                            className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary"></div>
                    </label>
                </div>

                {/* 2. Image Quality Slider (visible if compression enabled) */}
                {config.compressImages && (
                    <div className="p-4 rounded-xl bg-surface border border-border/40 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-text-heading">
                                {t('mediaBackoffice.pipeline.qualityLabel')}
                            </label>
                            <span className="text-sm font-mono font-bold text-secondary bg-secondary/10 px-2.5 py-0.5 rounded-md border border-secondary/20">
                                {config.imageQuality} %
                            </span>
                        </div>
                        <input
                            type="range"
                            min="50"
                            max="100"
                            step="1"
                            value={config.imageQuality}
                            onChange={(e) => setConfig({ ...config, imageQuality: parseInt(e.target.value) || 90 })}
                            className="w-full accent-secondary cursor-pointer h-2 bg-muted rounded-lg"
                        />
                        <div className="flex justify-between text-[11px] text-text-caption font-mono">
                            <span>50%</span>
                            <span>90%</span>
                            <span>100%</span>
                        </div>
                    </div>
                )}

                {/* 3. Resolution Constraints */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-surface border border-border/40 space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-text-caption">
                            {t('mediaBackoffice.pipeline.maxWidthLabel')}
                        </label>
                        <input
                            type="number"
                            min="640"
                            max="7680"
                            step="10"
                            value={config.imageMaxWidth}
                            onChange={(e) => setConfig({ ...config, imageMaxWidth: parseInt(e.target.value) || 1920 })}
                            className="w-full bg-surface-raised border border-border/50 rounded-lg px-3.5 py-2 text-sm text-text-heading font-mono focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div className="p-4 rounded-xl bg-surface border border-border/40 space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-text-caption">
                            {t('mediaBackoffice.pipeline.maxHeightLabel', 'Max Height (px)')}
                        </label>
                        <input
                            type="number"
                            min="480"
                            max="4320"
                            step="10"
                            value={config.imageMaxHeight}
                            onChange={(e) => setConfig({ ...config, imageMaxHeight: parseInt(e.target.value) || 1080 })}
                            className="w-full bg-surface-raised border border-border/50 rounded-lg px-3.5 py-2 text-sm text-text-heading font-mono focus:outline-none focus:border-secondary"
                        />
                    </div>
                </div>

                {/* 4. Quota and Max Upload Constraints */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-surface border border-border/40 space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-text-caption">
                            {t('mediaBackoffice.pipeline.maxUploadMb', 'Max Single Upload (MB)')}
                        </label>
                        <input
                            type="number"
                            min="5"
                            max="250"
                            value={maxUploadMb}
                            onChange={(e) => {
                                const mb = parseInt(e.target.value) || 50;
                                setConfig({ ...config, maxUploadSizeBytes: mb * 1024 * 1024 });
                            }}
                            className="w-full bg-surface-raised border border-border/50 rounded-lg px-3.5 py-2 text-sm text-text-heading font-mono focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div className="p-4 rounded-xl bg-surface border border-border/40 space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-text-caption">
                            {t('mediaBackoffice.pipeline.storageQuotaGb', 'Global Storage Quota (GB)')}
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="500"
                            value={storageQuotaGb}
                            onChange={(e) => {
                                const gb = parseInt(e.target.value) || 10;
                                setConfig({ ...config, storageQuotaBytes: gb * 1024 * 1024 * 1024 });
                            }}
                            className="w-full bg-surface-raised border border-border/50 rounded-lg px-3.5 py-2 text-sm text-text-heading font-mono focus:outline-none focus:border-secondary"
                        />
                    </div>
                </div>

                {/* Footer Save Button */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/30">
                    <button
                        type="button"
                        onClick={loadConfig}
                        disabled={saving}
                        className="px-4 py-2 text-xs font-medium text-text-caption hover:text-text-heading transition-colors"
                    >
                        {t('common.reset', 'Reset')}
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-secondary text-surface font-semibold text-xs tracking-wider uppercase hover:bg-secondary/90 transition-all shadow-md disabled:opacity-50"
                    >
                        {saving ? (
                            <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                {t('common.saving', 'Saving...')}
                            </>
                        ) : (
                            <>
                                <Check className="w-4 h-4" />
                                {t('mediaBackoffice.pipeline.saveBtn')}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MediaPipelineConfigPanel;
