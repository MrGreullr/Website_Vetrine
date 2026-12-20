import React from 'react';
import {
    Sparkles,
    Plus,
    RotateCcw,
    ArrowLeft,
    ArrowRight,
    Trash2,
    Image as ImageIcon,
    Quote
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AboutQuote } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { writeItemFieldForLang } from '@/features/settings/settingsLocalization';
import { AboutQuotesList } from './AboutQuotesList';

interface HeroTabProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
    heroImages: string[];
    setHeroImages: React.Dispatch<React.SetStateAction<string[]>>;
    aboutQuotes: AboutQuote[];
    setAboutQuotes: React.Dispatch<React.SetStateAction<AboutQuote[]>>;
    onOpenMediaPicker: (target: 'hero' | 'about') => void;
    defaultHeroSlides: string[];
    defaultAboutQuotes: AboutQuote[];
}

export const HeroTab: React.FC<HeroTabProps> = ({
    settings,
    onFieldChange,
    editLang = 'en',
    heroImages,
    setHeroImages,
    aboutQuotes,
    setAboutQuotes,
    onOpenMediaPicker,
    defaultHeroSlides,
    defaultAboutQuotes
}) => {
    const { t } = useTranslation();

    // Quotes handlers
    const handleAddQuote = () => {
        setAboutQuotes(prev => [
            ...prev,
            {
                title: t('siteContent.hero.newQuoteTitle'),
                text: t('siteContent.hero.newQuoteText'),
                author: ""
            }
        ]);
    };

    const handleUpdateQuote = (index: number, field: keyof AboutQuote, value: string) => {
        setAboutQuotes(prev => {
            const copy = [...prev];
            if (field === 'title' || field === 'text' || field === 'author') {
                copy[index] = writeItemFieldForLang(copy[index], field, editLang, value);
            }
            return copy;
        });
    };

    const handleDeleteQuote = (index: number) => {
        if (aboutQuotes.length <= 1) {
            alert(t('siteContent.hero.minQuoteAlert'));
            return;
        }
        setAboutQuotes(prev => prev.filter((_, idx) => idx !== index));
    };

    const handleMoveQuote = (index: number, direction: 'up' | 'down') => {
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= aboutQuotes.length) return;
        setAboutQuotes(prev => {
            const copy = [...prev];
            const [moved] = copy.splice(index, 1);
            copy.splice(targetIndex, 0, moved);
            return copy;
        });
    };

    return (
        <div className="space-y-6">
            {/* SECTION 1: HERO CONTENU & CARROUSEL */}
            <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
                <div className="border-b border-border-subtle pb-3">
                    <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-secondary" />
                        {t('siteContent.hero.sectionTitle')}
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('siteContent.hero.sectionSubtitle')}
                    </p>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.taglineLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Home.HeroTagline'] || ''}
                            onChange={e => onFieldChange('Home.HeroTagline', e.target.value)}
                            placeholder={t('siteContent.hero.taglinePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.headlineLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Home.HeroHeadline'] || ''}
                            onChange={e => onFieldChange('Home.HeroHeadline', e.target.value)}
                            placeholder={t('siteContent.hero.headlinePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.subtitleLabel')}
                        </label>
                        <textarea
                            rows={2}
                            value={settings['Home.HeroSubtitle'] || ''}
                            onChange={e => onFieldChange('Home.HeroSubtitle', e.target.value)}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>

                    {/* CARROUSEL HERO SECTION */}
                    <div className="pt-4 border-t border-border-subtle space-y-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                            <div>
                                <h4 className="font-heading font-bold text-text-heading text-sm flex items-center gap-2">
                                    <ImageIcon className="w-4 h-4 text-secondary" />
                                    {t('siteContent.hero.carouselTitle')}
                                </h4>
                                <p className="text-xs text-text-caption">
                                    {t('siteContent.hero.carouselSubtitle')}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => onOpenMediaPicker('hero')}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg shadow-sm"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    {t('siteContent.common.addFromMedia')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const url = window.prompt(t('siteContent.common.enterImageUrl'));
                                        if (url && url.trim()) {
                                            setHeroImages(prev => [...prev, url.trim()]);
                                        }
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-text-heading border border-border-subtle rounded-lg hover:border-secondary transition-colors"
                                >
                                    {t('siteContent.common.byUrl')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setHeroImages(defaultHeroSlides)}
                                    className="p-1.5 text-text-caption hover:text-text-heading text-xs"
                                    title={t('siteContent.hero.restorePhotosTitle')}
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                            {heroImages.map((img, idx) => (
                                <div
                                    key={idx}
                                    className="relative group rounded-xl overflow-hidden border border-border-subtle bg-background shadow-sm flex flex-col"
                                >
                                    <div className="aspect-[4/3] w-full bg-surface-inset relative overflow-hidden">
                                        <img
                                            src={img.startsWith('/') || img.startsWith('http') || img.startsWith('data:') ? img : `/${img}`}
                                            alt={`Slide ${idx + 1}`}
                                            className="w-full h-full object-cover"
                                            onError={(e) => { (e.target as HTMLImageElement).src = '/hero-residence-placeholder.webp'; }}
                                        />
                                        <span className="absolute top-1.5 left-1.5 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded font-mono">
                                            #{idx + 1}
                                        </span>
                                    </div>
                                    <div className="p-2 flex items-center justify-between gap-1 bg-card border-t border-border-subtle text-xs">
                                        <span className="text-[11px] text-text-caption truncate flex-1" title={img}>
                                            {img.split('/').pop()}
                                        </span>
                                        <div className="flex items-center gap-0.5 shrink-0">
                                            <button
                                                type="button"
                                                disabled={idx === 0}
                                                onClick={() => {
                                                    if (idx === 0) return;
                                                    setHeroImages(prev => {
                                                        const copy = [...prev];
                                                        const temp = copy[idx];
                                                        copy[idx] = copy[idx - 1];
                                                        copy[idx - 1] = temp;
                                                        return copy;
                                                    });
                                                }}
                                                className="p-1 text-text-caption hover:text-secondary disabled:opacity-30 disabled:cursor-not-allowed"
                                                title={t('siteContent.common.moveLeft')}
                                            >
                                                <ArrowLeft className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                disabled={idx === heroImages.length - 1}
                                                onClick={() => {
                                                    if (idx === heroImages.length - 1) return;
                                                    setHeroImages(prev => {
                                                        const copy = [...prev];
                                                        const temp = copy[idx];
                                                        copy[idx] = copy[idx + 1];
                                                        copy[idx + 1] = temp;
                                                        return copy;
                                                    });
                                                }}
                                                className="p-1 text-text-caption hover:text-secondary disabled:opacity-30 disabled:cursor-not-allowed"
                                                title={t('siteContent.common.moveRight')}
                                            >
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setHeroImages(prev => prev.filter((_, i) => i !== idx));
                                                }}
                                                className="p-1 text-text-caption hover:text-destructive"
                                                title={t('siteContent.hero.removeSlide')}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {heroImages.length === 0 && (
                            <p className="text-center py-6 text-xs text-text-caption bg-background/50 rounded-xl border border-dashed border-border-subtle">
                                {t('siteContent.hero.noHeroImages')}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* SECTION 2: PRÉSENTATION & CITATIONS (PAGE D'ACCUEIL) */}
            <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
                <div className="border-b border-border-subtle pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                            <Quote className="w-4 h-4 text-secondary" />
                            {t('siteContent.hero.aboutSectionTitle')}
                        </h3>
                        <p className="text-xs text-text-caption mt-0.5">
                            {t('siteContent.hero.aboutSectionSubtitle')}
                        </p>
                    </div>
                </div>

                {/* Text fields & CTA */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.aboutBadgeLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Home.AboutBadge'] || ''}
                            onChange={e => onFieldChange('Home.AboutBadge', e.target.value)}
                            placeholder={t('siteContent.hero.aboutBadgePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.aboutTitleLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Home.AboutTitle'] || ''}
                            onChange={e => onFieldChange('Home.AboutTitle', e.target.value)}
                            placeholder={t('siteContent.hero.aboutTitlePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.aboutDescLabel')}
                        </label>
                        <textarea
                            rows={3}
                            value={settings['Home.AboutDescription'] || ''}
                            onChange={e => onFieldChange('Home.AboutDescription', e.target.value)}
                            placeholder={t('siteContent.hero.aboutDescPlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.aboutBtnLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Home.AboutButtonText'] || ''}
                            onChange={e => onFieldChange('Home.AboutButtonText', e.target.value)}
                            placeholder={t('siteContent.hero.aboutBtnPlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.hero.aboutBtnLink')}
                        </label>
                        <input
                            type="text"
                            value={settings['Home.AboutButtonLink'] || ''}
                            onChange={e => onFieldChange('Home.AboutButtonLink', e.target.value)}
                            placeholder="/about"
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                </div>

                {/* Photo selection */}
                <div className="pt-3 border-t border-border-subtle">
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-2">
                        {t('siteContent.hero.aboutPhotoLabel')}
                    </label>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-background border border-border-subtle">
                        <div className="w-28 h-28 rounded-xl overflow-hidden border border-border-subtle bg-surface shrink-0 shadow-inner">
                            <img
                                src={settings['Home.AboutImageUrl'] || '/About_Section.webp'}
                                alt={t('siteContent.hero.aboutPhotoLabel')}
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).src = '/About_Section.webp'; }}
                            />
                        </div>
                        <div className="flex-1 space-y-2.5 w-full">
                            <input
                                type="text"
                                value={settings['Home.AboutImageUrl'] || ''}
                                onChange={e => onFieldChange('Home.AboutImageUrl', e.target.value)}
                                placeholder="/About_Section.webp"
                                className="w-full px-3.5 py-2 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => onOpenMediaPicker('about')}
                                    className="px-3.5 py-1.5 text-xs font-medium text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-all"
                                >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    {t('siteContent.common.chooseFromMedia')}
                                </button>
                                {settings['Home.AboutImageUrl'] && (
                                    <button
                                        type="button"
                                        onClick={() => onFieldChange('Home.AboutImageUrl', '')}
                                        className="px-3 py-1.5 text-xs text-text-caption hover:text-text-heading border border-border-subtle rounded-lg transition-colors"
                                    >
                                        {t('siteContent.common.resetDefault')}
                                    </button>
                                )}
                            </div>
                            <p className="text-[11px] text-text-caption">
                                {t('siteContent.hero.aboutPhotoHint')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Quotes & Values Dynamic List */}
                <AboutQuotesList
                    quotes={aboutQuotes}
                    editLang={editLang}
                    onAdd={handleAddQuote}
                    onUpdate={handleUpdateQuote}
                    onDelete={handleDeleteQuote}
                    onMove={handleMoveQuote}
                    onResetDefaults={() => setAboutQuotes(defaultAboutQuotes)}
                />
            </div>

            {/* SECTION 3: CHIFFRES CLÉS (STATISTIQUES) */}
            <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
                <div className="border-b border-border-subtle pb-3">
                    <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-secondary" />
                        {t('siteContent.hero.statsTitle')}
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('siteContent.hero.statsSubtitle')}
                    </p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-xs text-text-caption mb-1">{t('siteContent.hero.statYears')}</label>
                        <input
                            type="text"
                            value={settings['Home.StatsYears'] || ''}
                            onChange={e => onFieldChange('Home.StatsYears', e.target.value)}
                            placeholder="15+"
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-text-caption mb-1">{t('siteContent.hero.statProjects')}</label>
                        <input
                            type="text"
                            value={settings['Home.StatsProjects'] || ''}
                            onChange={e => onFieldChange('Home.StatsProjects', e.target.value)}
                            placeholder="10+"
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-text-caption mb-1">{t('siteContent.hero.statZones')}</label>
                        <input
                            type="text"
                            value={settings['Home.StatsWilayas'] || ''}
                            onChange={e => onFieldChange('Home.StatsWilayas', e.target.value)}
                            placeholder="3"
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-text-caption mb-1">{t('siteContent.hero.statQuality')}</label>
                        <input
                            type="text"
                            value={settings['Home.StatsQuality'] || ''}
                            onChange={e => onFieldChange('Home.StatsQuality', e.target.value)}
                            placeholder="100%"
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
