import React from 'react';
import { Building2, Image as ImageIcon, ShieldCheck, Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLang } from '@/stores/language.store';

interface AboutStorySectionProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    onOpenMediaPicker: () => void;
    editLang?: SupportedLang;
}

export const AboutStorySection: React.FC<AboutStorySectionProps> = ({
    settings,
    onFieldChange,
    onOpenMediaPicker
}) => {
    const { t } = useTranslation();
    const currentImageUrl = settings['About.StoryImageUrl'] || '/hero-residence-placeholder.webp';

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-secondary" />
                    {t('siteContent.about.storyTitle')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.about.storyDesc')}
                </p>
            </div>

            <div className="space-y-5">
                {/* Story Headings */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.about.storyBadge')}
                        </label>
                        <input
                            type="text"
                            value={settings['About.StoryBadge'] ?? ''}
                            onChange={e => onFieldChange('About.StoryBadge', e.target.value)}
                            placeholder={t('siteContent.about.storyBadgePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.about.storyHeading')}
                        </label>
                        <input
                            type="text"
                            value={settings['About.StoryTitle'] ?? ''}
                            onChange={e => onFieldChange('About.StoryTitle', e.target.value)}
                            placeholder={t('siteContent.about.storyHeadingPlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>
                </div>

                {/* Narrative Description */}
                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.storyBody')}
                    </label>
                    <textarea
                        rows={4}
                        value={settings['About.StoryDescription'] ?? ''}
                        onChange={e => onFieldChange('About.StoryDescription', e.target.value)}
                        placeholder={t('siteContent.about.storyBodyPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors leading-relaxed"
                    />
                </div>

                {/* Image & Preview */}
                <div className="space-y-3 pt-3 border-t border-border-subtle">
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider">
                        {t('siteContent.about.storyImage')}
                    </label>
                    <div className="flex flex-col sm:flex-row items-start gap-4 p-4 rounded-xl bg-surface-sunken/40 border border-border-subtle">
                        <div className="w-full sm:w-48 h-32 rounded-lg overflow-hidden border border-border-subtle shrink-0 bg-background relative shadow-inner">
                            <img
                                src={currentImageUrl}
                                alt={t('siteContent.about.storyImage')}
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).src = '/hero-residence-placeholder.webp'; }}
                            />
                        </div>
                        <div className="flex-1 space-y-2 w-full">
                            <input
                                type="text"
                                value={settings['About.StoryImageUrl'] || ''}
                                onChange={e => onFieldChange('About.StoryImageUrl', e.target.value)}
                                placeholder="/hero-residence-placeholder.webp"
                                className="w-full px-3 py-1.5 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={onOpenMediaPicker}
                                    className="px-3 py-1.5 text-xs font-medium text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-all"
                                >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    {t('siteContent.common.chooseFromMedia')}
                                </button>
                                {settings['About.StoryImageUrl'] && (
                                    <button
                                        type="button"
                                        onClick={() => onFieldChange('About.StoryImageUrl', '')}
                                        className="px-2.5 py-1.5 text-xs text-text-caption hover:text-text-heading border border-border-subtle rounded-lg transition-colors"
                                    >
                                        {t('siteContent.common.resetDefault')}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Legal & Partner Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-border-subtle">
                    {/* Legal Box */}
                    <div className="space-y-3 p-4 rounded-xl bg-surface-sunken/30 border border-border-subtle">
                        <div className="flex items-center gap-2 text-xs font-bold text-text-heading">
                            <ShieldCheck className="w-4 h-4 text-secondary" />
                            {t('siteContent.about.legalBoxTitle')}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.about.legalBoxBadge')}
                            </label>
                            <input
                                type="text"
                                value={settings['About.LegalBadge'] ?? ''}
                                onChange={e => onFieldChange('About.LegalBadge', e.target.value)}
                                placeholder={t('siteContent.about.legalBoxBadgePlaceholder')}
                                className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.about.legalBoxText')}
                            </label>
                            <textarea
                                rows={3}
                                value={settings['About.Philosophy'] ?? ''}
                                onChange={e => onFieldChange('About.Philosophy', e.target.value)}
                                placeholder={t('siteContent.about.heroMissionPlaceholder')}
                                className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>

                    {/* Partner Architect */}
                    <div className="space-y-3 p-4 rounded-xl bg-surface-sunken/30 border border-border-subtle">
                        <div className="flex items-center gap-2 text-xs font-bold text-text-heading">
                            <Compass className="w-4 h-4 text-secondary" />
                            {t('siteContent.about.partnerBoxTitle')}
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.about.partnerLabel')}
                            </label>
                            <input
                                type="text"
                                value={settings['About.ArchitectLabel'] ?? ''}
                                onChange={e => onFieldChange('About.ArchitectLabel', e.target.value)}
                                placeholder={t('siteContent.about.partnerLabelPlaceholder')}
                                className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.about.partnerName')}
                            </label>
                            <textarea
                                rows={3}
                                value={settings['About.Architect'] ?? ''}
                                onChange={e => onFieldChange('About.Architect', e.target.value)}
                                placeholder={t('siteContent.about.partnerNamePlaceholder')}
                                className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
