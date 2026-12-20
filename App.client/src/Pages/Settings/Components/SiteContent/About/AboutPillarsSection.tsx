import React from 'react';
import { Layers, Plus, Trash2, ArrowUp, ArrowDown, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AboutPillar } from '@/features/settings/siteSettings.service';
import { DEFAULT_ABOUT_PILLARS } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { readItemFieldForLang, writeItemFieldForLang } from '@/features/settings/settingsLocalization';

interface AboutPillarsSectionProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
    pillars: AboutPillar[];
    setPillars: React.Dispatch<React.SetStateAction<AboutPillar[]>>;
}

export const AboutPillarsSection: React.FC<AboutPillarsSectionProps> = ({
    settings,
    onFieldChange,
    editLang = 'en',
    pillars,
    setPillars
}) => {
    const { t } = useTranslation();

    const handleAdd = () => {
        const nextNum = (pillars.length + 1).toString().padStart(2, '0');
        setPillars(prev => [
            ...prev,
            {
                number: nextNum,
                title: t('siteContent.about.newPillarTitle'),
                description: t('siteContent.about.newPillarDesc')
            }
        ]);
    };

    const handleUpdate = (index: number, field: keyof AboutPillar, value: string) => {
        setPillars(prev => {
            const copy = [...prev];
            if (field === 'title' || field === 'description') {
                copy[index] = writeItemFieldForLang(copy[index], field, editLang, value);
            } else {
                copy[index] = { ...copy[index], [field]: value };
            }
            return copy;
        });
    };

    const handleDelete = (index: number) => {
        if (pillars.length <= 1) {
            alert(t('siteContent.about.minPillarAlert'));
            return;
        }
        setPillars(prev => prev.filter((_, i) => i !== index));
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= pillars.length) return;
        setPillars(prev => {
            const copy = [...prev];
            const [item] = copy.splice(index, 1);
            copy.splice(targetIndex, 0, item);
            return copy;
        });
    };

    const handleReset = () => {
        if (confirm(t('siteContent.about.resetPillarsConfirm'))) {
            setPillars(DEFAULT_ABOUT_PILLARS);
        }
    };

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border-subtle pb-3">
                <div>
                    <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                        <Layers className="w-4 h-4 text-secondary" />
                        {t('siteContent.about.pillarsTitle')}
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('siteContent.about.pillarsDesc')}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleReset}
                        className="px-2.5 py-1.5 text-xs text-text-caption hover:text-text-heading border border-border-subtle rounded-lg inline-flex items-center gap-1 transition-colors"
                        title={t('siteContent.common.resetDefault')}
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t('siteContent.reset')}
                    </button>
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="px-3 py-1.5 text-xs font-bold text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-all"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        {t('siteContent.about.addPillar')}
                    </button>
                </div>
            </div>

            {/* Surtitre & Titre de la section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.pillarsBadge')}
                    </label>
                    <input
                        type="text"
                        value={settings['About.PillarsBadge'] ?? ''}
                        onChange={e => onFieldChange('About.PillarsBadge', e.target.value)}
                        placeholder={t('siteContent.about.pillarsBadgePlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.pillarsHeading')}
                    </label>
                    <input
                        type="text"
                        value={settings['About.PillarsTitle'] ?? ''}
                        onChange={e => onFieldChange('About.PillarsTitle', e.target.value)}
                        placeholder={t('siteContent.about.pillarsHeadingPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                    />
                </div>
            </div>

            {/* Dynamic List */}
            <div className="space-y-4">
                {pillars.map((pillar, idx) => (
                    <div
                        key={idx}
                        className="p-4 rounded-xl bg-surface-sunken/40 border border-border-subtle space-y-3 group hover:border-secondary/30 transition-colors"
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={pillar.number || ''}
                                    onChange={e => handleUpdate(idx, 'number', e.target.value)}
                                    placeholder="01"
                                    className="w-12 text-center px-2 py-1 text-xs font-bold text-secondary bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                                <span className="text-xs font-bold text-text-heading">
                                    {t('siteContent.about.pillarIndex', { index: idx + 1 })}
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => handleMove(idx, 'up')}
                                    disabled={idx === 0}
                                    className="p-1.5 text-text-caption hover:text-text-heading disabled:opacity-30 rounded transition-colors"
                                    title={t('siteContent.common.moveUp')}
                                >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleMove(idx, 'down')}
                                    disabled={idx === pillars.length - 1}
                                    className="p-1.5 text-text-caption hover:text-text-heading disabled:opacity-30 rounded transition-colors"
                                    title={t('siteContent.common.moveDown')}
                                >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(idx)}
                                    className="p-1.5 text-destructive/70 hover:text-destructive hover:bg-destructive/10 rounded transition-colors ms-1"
                                    title={t('siteContent.common.delete')}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.about.pillarTitle')}
                            </label>
                            <input
                                type="text"
                                value={readItemFieldForLang(pillar, 'title', editLang)}
                                onChange={e => handleUpdate(idx, 'title', e.target.value)}
                                placeholder={t('siteContent.about.pillarTitlePlaceholder')}
                                className="w-full px-3 py-1.5 text-sm font-semibold bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.about.pillarDesc')}
                            </label>
                            <textarea
                                rows={2}
                                value={readItemFieldForLang(pillar, 'description', editLang)}
                                onChange={e => handleUpdate(idx, 'description', e.target.value)}
                                placeholder={t('siteContent.about.pillarDescPlaceholder')}
                                className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
