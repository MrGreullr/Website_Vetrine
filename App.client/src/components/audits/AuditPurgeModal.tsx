import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, AlertTriangle, Calendar, Loader2, CheckCircle2, Database, Info } from 'lucide-react';
import { AuditService } from '@/features/audit/audit.service';
import { formatLocalizedDate } from '@/utils/formatDate';
import type { PurgeAuditsPreview, PurgeAuditsResult } from '@/types/audit.types';

interface AuditPurgeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPurgeSuccess: (result: PurgeAuditsResult) => void;
}

interface PresetOption {
    key: string;
    days: number | null;
    badgeKey?: string;
}

const PRESET_OPTIONS: PresetOption[] = [
    { key: 'all', days: 0, badgeKey: 'allBadge' },
    { key: 'older24h', days: 1 },
    { key: 'older7d', days: 7 },
    { key: 'older30d', days: 30 },
    { key: 'older60d', days: 60 },
    { key: 'older90d', days: 90 },
    { key: 'custom', days: null },
];

export const AuditPurgeModal: React.FC<AuditPurgeModalProps> = ({ isOpen, onClose, onPurgeSuccess }) => {
    const { t } = useTranslation();
    const [selectedDays, setSelectedDays] = useState<number | null>(0);
    const [customDate, setCustomDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

    const [preview, setPreview] = useState<PurgeAuditsPreview | null>(null);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);
    const [isPurging, setIsPurging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmPhrase, setConfirmPhrase] = useState('');

    const todayStr = new Date().toISOString().split('T')[0];
    const confirmWord = t('auditPurge.confirmWord');

    const [prevFetchParams, setPrevFetchParams] = useState({ isOpen: false, days: selectedDays, date: customDate });
    if (prevFetchParams.isOpen !== isOpen || prevFetchParams.days !== selectedDays || prevFetchParams.date !== customDate) {
        setPrevFetchParams({ isOpen, days: selectedDays, date: customDate });
        if (isOpen) {
            setIsLoadingPreview(true);
            setError(null);
            if (!prevFetchParams.isOpen) {
                setConfirmPhrase('');
            }
        }
    }

    useEffect(() => {
        if (!isOpen) return;

        let isSubscribed = true;
        const req = selectedDays !== null
            ? { retentionDays: selectedDays }
            : { cutoffDateUtc: `${customDate}T23:59:59.999Z` };

        AuditService.getPurgePreview(req)
            .then(data => {
                if (isSubscribed) setPreview(data);
            })
            .catch(() => {
                if (isSubscribed) setError(t('auditPurge.previewError'));
            })
            .finally(() => {
                if (isSubscribed) setIsLoadingPreview(false);
            });

        return () => {
            isSubscribed = false;
        };
    }, [isOpen, selectedDays, customDate, t]);

    if (!isOpen) return null;

    const handleExecutePurge = async () => {
        if (!preview || preview.auditTrailsCount === 0) return;
        setIsPurging(true);
        setError(null);
        try {
            const req = selectedDays !== null
                ? { retentionDays: selectedDays }
                : { cutoffDateUtc: `${customDate}T23:59:59.999Z` };

            const result = await AuditService.purgeAudits(req);
            onPurgeSuccess(result);
            onClose();
        } catch {
            setError(t('auditPurge.purgeError'));
        } finally {
            setIsPurging(false);
        }
    };

    const isConfirmed = confirmPhrase.trim().toUpperCase() === confirmWord.toUpperCase();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div
                className="bg-card border border-border-subtle rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl animate-scale-up"
                role="dialog"
                aria-modal="true"
            >
                <div className="p-6 bg-destructive/10 border-b border-destructive/20 flex items-start gap-4">
                    <div className="p-3 bg-destructive/20 text-destructive rounded-xl shrink-0">
                        <Trash2 className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-heading font-bold text-destructive">{t('auditPurge.title')}</h3>
                        <p className="text-xs text-text-caption mt-1 leading-relaxed">{t('auditPurge.subtitle')}</p>
                    </div>
                </div>

                <div className="p-6 space-y-6">
                    {error && (
                        <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2.5">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-2.5">
                            {t('auditPurge.presetsLabel')}
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {PRESET_OPTIONS.map((opt) => {
                                const isSelected = selectedDays === opt.days;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setSelectedDays(opt.days)}
                                        className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all text-center relative ${
                                            isSelected
                                                ? 'bg-secondary text-secondary-foreground border-secondary shadow-sm font-bold'
                                                : 'bg-background hover:bg-state-hover border-border-subtle text-text-body'
                                        }`}
                                    >
                                        <span>{t(`auditPurge.presets.${opt.key}`)}</span>
                                        {opt.badgeKey && (
                                            <span className="block text-[9px] uppercase tracking-wider opacity-80 mt-0.5">
                                                {t(`auditPurge.presets.${opt.badgeKey}`)}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {selectedDays === null && (
                            <div className="mt-3.5 flex flex-wrap items-center gap-2 p-3 bg-surface-sunken/40 border border-border-subtle rounded-xl">
                                <Calendar className="w-4 h-4 text-text-caption shrink-0" />
                                <span className="text-xs text-text-caption">{t('auditPurge.purgeUntil')}</span>
                                <input
                                    type="date"
                                    max={todayStr}
                                    value={customDate}
                                    onChange={(e) => setCustomDate(e.target.value)}
                                    className="px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary text-text-heading font-medium"
                                />
                                <span className="text-[11px] text-text-caption italic">{t('auditPurge.fullDayIncluded')}</span>
                            </div>
                        )}
                    </div>

                    <div className="bg-surface-sunken/60 border border-border-subtle rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-text-heading flex items-center gap-1.5">
                                <Database className="w-4 h-4 text-secondary" />
                                {t('auditLedger.dataTab')}
                            </span>
                            {isLoadingPreview && (
                                <span className="flex items-center gap-1 text-text-caption">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    {t('auditPurge.calculating')}
                                </span>
                            )}
                        </div>

                        {preview && (
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3 pt-1">
                                    <div className="bg-background/90 p-3 rounded-lg border border-border-subtle">
                                        <div className="text-[11px] text-text-caption">
                                            {t('auditPurge.outOfTotal', { total: preview.totalAuditsInDb.toLocaleString() })}
                                        </div>
                                        <div className="text-xl font-bold font-serif text-text-heading mt-0.5">
                                            {preview.totalAuditsInDb.toLocaleString()}
                                        </div>
                                    </div>
                                    <div className={`p-3 rounded-lg border ${
                                        preview.auditTrailsCount > 0
                                            ? 'bg-destructive/10 border-destructive/30 text-destructive'
                                            : 'bg-background/90 border-border-subtle text-text-body'
                                    }`}>
                                        <div className="text-[11px] font-medium opacity-80">{t('auditPurge.recordsToDelete')}</div>
                                        <div className="text-xl font-bold font-serif mt-0.5">
                                            {preview.auditTrailsCount.toLocaleString()}
                                        </div>
                                    </div>
                                </div>

                                <div className="text-xs text-text-caption flex items-center justify-between gap-2 pt-1 border-t border-border-subtle/50">
                                    <span>{t('auditPurge.cutoffUtcLabel')}</span>
                                    <span className="font-mono font-medium text-text-heading">
                                        {formatLocalizedDate(preview.cutoffDateUtc, {
                                            year: 'numeric',
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </span>
                                </div>

                                <div className="p-3 rounded-lg bg-secondary/10 border border-secondary/20 text-xs flex items-start gap-2">
                                    <Info className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                                    <p>{t('auditPurge.chainAnchorNotice')}</p>
                                </div>

                                {preview.totalAuditsInDb > 0 && preview.auditTrailsCount === 0 && (
                                    <p className="text-xs text-text-caption">{t('auditPurge.zeroRecordsInfo')}</p>
                                )}
                            </div>
                        )}
                    </div>

                    {preview && preview.auditTrailsCount > 0 && (
                        <div className="space-y-2 pt-2 border-t border-border-subtle">
                            <label className="block text-xs text-text-caption">
                                {t('auditPurge.confirmPrompt', { word: confirmWord })}
                            </label>
                            <input
                                type="text"
                                value={confirmPhrase}
                                onChange={(e) => setConfirmPhrase(e.target.value)}
                                placeholder={t('auditPurge.confirmPlaceholder')}
                                dir="ltr"
                                className="w-full px-3 py-2 text-sm font-mono tracking-widest bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-destructive text-text-heading uppercase"
                            />
                        </div>
                    )}
                </div>

                <div className="p-4 md:p-6 bg-surface-sunken/40 border-t border-border-subtle flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPurging}
                        className="px-4 py-2.5 text-xs font-semibold text-text-body hover:bg-state-hover rounded-lg transition-colors"
                    >
                        {t('auditPurge.cancelBtn')}
                    </button>

                    <button
                        type="button"
                        onClick={handleExecutePurge}
                        disabled={!isConfirmed || isPurging || !preview || preview.auditTrailsCount === 0}
                        className="px-5 py-2.5 text-xs font-bold text-white bg-destructive hover:brightness-110 rounded-lg transition-all shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {isPurging ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {t('auditPurge.executing')}
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-4 h-4" />
                                {t('auditPurge.executeBtn', { count: preview?.auditTrailsCount ?? 0 })}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
