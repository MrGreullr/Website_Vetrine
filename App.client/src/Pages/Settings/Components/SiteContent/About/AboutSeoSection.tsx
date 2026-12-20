import React from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLang } from '@/stores/language.store';

interface AboutSeoSectionProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
}

export const AboutSeoSection: React.FC<AboutSeoSectionProps> = ({
    settings,
    onFieldChange
}) => {
    const { t } = useTranslation();

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <Search className="w-4 h-4 text-secondary" />
                    {t('siteContent.about.seoHeading')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.about.seoDesc')}
                </p>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.seoTitleLabel')}
                    </label>
                    <input
                        type="text"
                        value={settings['About.SeoTitle'] ?? ''}
                        onChange={e => onFieldChange('About.SeoTitle', e.target.value)}
                        placeholder={t('siteContent.about.seoTitlePlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.seoDescLabel')}
                    </label>
                    <textarea
                        rows={2}
                        value={settings['About.SeoDescription'] ?? ''}
                        onChange={e => onFieldChange('About.SeoDescription', e.target.value)}
                        placeholder={t('siteContent.about.seoDescPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                    />
                </div>
            </div>
        </div>
    );
};
