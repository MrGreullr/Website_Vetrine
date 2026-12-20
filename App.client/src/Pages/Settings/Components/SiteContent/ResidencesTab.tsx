import React from 'react';
import { Home, Image as ImageIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLang } from '@/stores/language.store';

interface ResidencesTabProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    onOpenMediaPicker: (target: 'residences') => void;
    editLang?: SupportedLang;
}

export const ResidencesTab: React.FC<ResidencesTabProps> = ({
    settings,
    onFieldChange,
    onOpenMediaPicker
}) => {
    const { t } = useTranslation();

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <Home className="w-4 h-4 text-secondary" />
                    {t('siteContent.residences.heading')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.residences.subtitle')}
                </p>
            </div>

            <div className="space-y-6">
                {/* 1. Hero Background Image */}
                <div className="space-y-3">
                    <h4 className="font-heading font-bold text-text-heading text-sm flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-secondary" />
                        {t('siteContent.residences.heroBgTitle')}
                    </h4>
                    <div className="flex flex-col sm:flex-row items-start gap-4 p-4 rounded-xl bg-surface-sunken/40 border border-border-subtle">
                        <div className="w-full sm:w-48 h-28 rounded-lg overflow-hidden border border-border-subtle shrink-0 bg-background relative shadow-inner">
                            <img
                                src={settings['Residences.HeroImage'] || '/hero-residence-placeholder.webp'}
                                alt={t('siteContent.residences.heroBgTitle')}
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).src = '/hero-residence-placeholder.webp'; }}
                            />
                        </div>
                        <div className="flex-1 space-y-2 w-full">
                            <input
                                type="text"
                                value={settings['Residences.HeroImage'] || ''}
                                onChange={e => onFieldChange('Residences.HeroImage', e.target.value)}
                                placeholder="/hero-residence-placeholder.webp"
                                className="w-full px-3 py-1.5 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => onOpenMediaPicker('residences')}
                                    className="px-3 py-1.5 text-xs font-medium text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shadow-sm"
                                >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    {t('siteContent.common.chooseFromMedia')}
                                </button>
                                {settings['Residences.HeroImage'] && (
                                    <button
                                        type="button"
                                        onClick={() => onFieldChange('Residences.HeroImage', '')}
                                        className="px-2.5 py-1.5 text-xs text-text-caption hover:text-text-heading border border-border-subtle rounded-lg"
                                    >
                                        {t('siteContent.common.resetDefault')}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Hero Headlines & Slogans */}
                <div className="pt-4 border-t border-border-subtle space-y-4">
                    <h4 className="font-heading font-bold text-text-heading text-sm">
                        {t('siteContent.residences.headlinesTitle')}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.badgeLabel')}
                            </label>
                            <input
                                type="text"
                                value={settings['Residences.Badge'] || ''}
                                onChange={e => onFieldChange('Residences.Badge', e.target.value)}
                                placeholder={t('siteContent.residences.badgePlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.titleLabel')}
                            </label>
                            <input
                                type="text"
                                value={settings['Residences.HeroTitle'] || ''}
                                onChange={e => onFieldChange('Residences.HeroTitle', e.target.value)}
                                placeholder={t('siteContent.residences.titlePlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.accentTitleLabel')}
                            </label>
                            <input
                                type="text"
                                value={settings['Residences.HeroTitleAccent'] || ''}
                                onChange={e => onFieldChange('Residences.HeroTitleAccent', e.target.value)}
                                placeholder={t('siteContent.residences.accentTitlePlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.descLabel')}
                            </label>
                            <textarea
                                rows={3}
                                value={settings['Residences.HeroSubtitle'] || ''}
                                onChange={e => onFieldChange('Residences.HeroSubtitle', e.target.value)}
                                placeholder={t('siteContent.residences.descPlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                </div>

                {/* 3. Hero Metrics / Stats */}
                <div className="pt-4 border-t border-border-subtle space-y-4">
                    <h4 className="font-heading font-bold text-text-heading text-sm">
                        {t('siteContent.residences.statsTitle')}
                    </h4>
                    <p className="text-xs text-text-caption -mt-2">
                        {t('siteContent.residences.statsHint')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-3 bg-surface-sunken/40 border border-border-subtle rounded-xl space-y-2">
                            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">{t('siteContent.residences.stat1Header')}</span>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.label')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.StatProjectsLabel'] || ''}
                                    onChange={e => onFieldChange('Residences.StatProjectsLabel', e.target.value)}
                                    placeholder={t('siteContent.residences.stat1Placeholder')}
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>

                        <div className="p-3 bg-surface-sunken/40 border border-border-subtle rounded-xl space-y-2">
                            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">{t('siteContent.residences.stat2Header')}</span>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.value')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.Stat2Value'] || ''}
                                    onChange={e => onFieldChange('Residences.Stat2Value', e.target.value)}
                                    placeholder="100%"
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.label')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.Stat2Label'] || ''}
                                    onChange={e => onFieldChange('Residences.Stat2Label', e.target.value)}
                                    placeholder={t('siteContent.residences.stat2LabelPlaceholder')}
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>

                        <div className="p-3 bg-surface-sunken/40 border border-border-subtle rounded-xl space-y-2">
                            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">{t('siteContent.residences.stat3Header')}</span>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.value')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.Stat3Value'] || ''}
                                    onChange={e => onFieldChange('Residences.Stat3Value', e.target.value)}
                                    placeholder="3"
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.label')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.Stat3Label'] || ''}
                                    onChange={e => onFieldChange('Residences.Stat3Label', e.target.value)}
                                    placeholder={t('siteContent.residences.stat3LabelPlaceholder')}
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>

                        <div className="p-3 bg-surface-sunken/40 border border-border-subtle rounded-xl space-y-2">
                            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">{t('siteContent.residences.stat4Header')}</span>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.value')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.Stat4Value'] || ''}
                                    onChange={e => onFieldChange('Residences.Stat4Value', e.target.value)}
                                    placeholder="RBAC"
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] text-text-caption mb-1">{t('siteContent.common.label')}</label>
                                <input
                                    type="text"
                                    value={settings['Residences.Stat4Label'] || ''}
                                    onChange={e => onFieldChange('Residences.Stat4Label', e.target.value)}
                                    placeholder={t('siteContent.residences.stat4LabelPlaceholder')}
                                    className="w-full px-2.5 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. Guarantees & Trust Section */}
                <div className="pt-4 border-t border-border-subtle space-y-4">
                    <h4 className="font-heading font-bold text-text-heading text-sm">
                        {t('siteContent.residences.guaranteesTitle')}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.guaranteesBadge')}
                            </label>
                            <input
                                type="text"
                                value={settings['Residences.GuaranteesBadge'] || ''}
                                onChange={e => onFieldChange('Residences.GuaranteesBadge', e.target.value)}
                                placeholder={t('siteContent.residences.guaranteesBadgePlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.guaranteesHeading')}
                            </label>
                            <input
                                type="text"
                                value={settings['Residences.GuaranteesTitle'] || ''}
                                onChange={e => onFieldChange('Residences.GuaranteesTitle', e.target.value)}
                                placeholder={t('siteContent.residences.guaranteesHeadingPlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.residences.guaranteesDesc')}
                            </label>
                            <textarea
                                rows={2}
                                value={settings['Residences.GuaranteesDescription'] || ''}
                                onChange={e => onFieldChange('Residences.GuaranteesDescription', e.target.value)}
                                placeholder={t('siteContent.residences.guaranteesDescPlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
