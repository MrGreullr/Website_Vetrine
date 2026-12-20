import React from 'react';
import { BarChart3, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLang } from '@/stores/language.store';

interface AboutStatsSectionProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
}

export const AboutStatsSection: React.FC<AboutStatsSectionProps> = ({
    settings,
    onFieldChange
}) => {
    const { t } = useTranslation();

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-secondary" />
                    {t('siteContent.about.statsTitle')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.about.statsDesc')}
                </p>
            </div>

            <div className="p-3.5 rounded-xl bg-secondary/5 border border-secondary/20 flex items-start gap-3">
                <Info className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <p className="text-xs text-text-caption leading-relaxed">
                    {t('siteContent.about.statsTip')}
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { idx: 1, valKey: 'About.Stat1Value', lblKey: 'About.Stat1Label', homeFallback: settings['Home.StatsYears'] || '15+', lblPlaceholder: t('siteContent.hero.statYears') },
                    { idx: 2, valKey: 'About.Stat2Value', lblKey: 'About.Stat2Label', homeFallback: settings['Home.StatsProjects'] || '10+', lblPlaceholder: t('siteContent.hero.statProjects') },
                    { idx: 3, valKey: 'About.Stat3Value', lblKey: 'About.Stat3Label', homeFallback: settings['Home.StatsWilayas'] || '3', lblPlaceholder: t('siteContent.hero.statZones') },
                    { idx: 4, valKey: 'About.Stat4Value', lblKey: 'About.Stat4Label', homeFallback: settings['Home.StatsQuality'] || '100%', lblPlaceholder: t('siteContent.hero.statQuality') },
                ].map((stat) => (
                    <div key={stat.idx} className="p-4 rounded-xl bg-surface-sunken/40 border border-border-subtle space-y-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">
                            {t('siteContent.about.statIndex', { index: stat.idx })}
                        </span>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption mb-1">
                                {t('siteContent.common.value')}
                            </label>
                            <input
                                type="text"
                                value={settings[stat.valKey] || ''}
                                onChange={e => onFieldChange(stat.valKey, e.target.value)}
                                placeholder={stat.homeFallback}
                                className="w-full px-3 py-1.5 text-sm font-bold text-secondary bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption mb-1">
                                {t('siteContent.common.label')}
                            </label>
                            <input
                                type="text"
                                value={settings[stat.lblKey] ?? ''}
                                onChange={e => onFieldChange(stat.lblKey, e.target.value)}
                                placeholder={stat.lblPlaceholder}
                                className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
