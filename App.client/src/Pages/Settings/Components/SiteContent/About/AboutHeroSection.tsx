import React from 'react';
import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLang } from '@/stores/language.store';

interface AboutHeroSectionProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
}

export const AboutHeroSection: React.FC<AboutHeroSectionProps> = ({
    settings,
    onFieldChange
}) => {
    const { t } = useTranslation();

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-secondary" />
                    {t('siteContent.about.heroTitle')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.about.heroDesc')}
                </p>
            </div>

            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.about.heroBadge')}
                        </label>
                        <input
                            type="text"
                            value={settings['About.HeroBadge'] ?? ''}
                            onChange={e => onFieldChange('About.HeroBadge', e.target.value)}
                            placeholder={t('siteContent.about.heroBadgePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.about.heroHeadline')}
                        </label>
                        <input
                            type="text"
                            value={settings['About.HeroTitle'] ?? ''}
                            onChange={e => onFieldChange('About.HeroTitle', e.target.value)}
                            placeholder={t('siteContent.about.heroHeadlinePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.heroMission')}
                    </label>
                    <textarea
                        rows={3}
                        value={settings['About.HeroSubtitle'] ?? settings['About.Mission'] ?? ''}
                        onChange={e => {
                            onFieldChange('About.HeroSubtitle', e.target.value);
                            onFieldChange('About.Mission', e.target.value);
                        }}
                        placeholder={t('siteContent.about.heroMissionPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>
            </div>
        </div>
    );
};
