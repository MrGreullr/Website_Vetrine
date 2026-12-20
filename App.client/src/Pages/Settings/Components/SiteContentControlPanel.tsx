import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { 
    Save, 
    RotateCcw, 
    Phone, 
    Globe, 
    Sparkles, 
    Newspaper, 
    Check, 
    AlertCircle, 
    Building2,
    MapPin,
    Home,
    ExternalLink,
    Search
} from 'lucide-react';
import axios from 'axios';
import { 
    siteSettingsService, 
    type SiteArticle, 
    type LocationItem, 
    type AboutQuote,
    type AboutPillar,
    type AboutProgramSpec,
    DEFAULT_ABOUT_PILLARS,
    DEFAULT_ABOUT_PROGRAM_SPECS,
    DEFAULT_ABOUT_QUOTES,
    DEFAULT_HERO_SLIDES
} from '@/features/settings/siteSettings.service';
import { MediaSelectDialog } from '@/components/Media/MediaSelectDialog';
import type { MediaAsset } from '@/types/media.types';

import { ContactTab } from './SiteContent/ContactTab';
import { HeroTab } from './SiteContent/HeroTab';
import { ResidencesTab } from './SiteContent/ResidencesTab';
import { AboutTab } from './SiteContent/AboutTab';
import { LocationsTab } from './SiteContent/LocationsTab';
import { NewsTab } from './SiteContent/NewsTab';
import { SeoTab } from './SiteContent/SeoTab';
import { invalidatePublicSettingsCache } from '@/features/settings/useSiteSettings';
import { useLanguageStore, type SupportedLang } from '@/stores/language.store';
import { ActiveLanguageTabs, resolveActiveEditLang } from '@/components/common/LocalizedField';
import {
    NON_LOCALIZED_SETTING_KEYS,
    applyAdminLocalizedFieldChange,
    buildScopedSettingsView,
} from '@/features/settings/settingsLocalization';

const TAB_PREVIEW_KEYS: Record<string, { path: string; key: string }> = {
    hero: { path: '/', key: 'siteContent.previews.hero' },
    residences: { path: '/catalog', key: 'siteContent.previews.residences' },
    about: { path: '/about', key: 'siteContent.previews.about' },
    locations: { path: '/', key: 'siteContent.previews.locations' },
    news: { path: '/actualites', key: 'siteContent.previews.news' },
    contact: { path: '/contact', key: 'siteContent.previews.contact' },
    seo: { path: '/', key: 'siteContent.previews.seo' },
};

function parseJsonOrDefault<T>(jsonStr: string | undefined, defaultValue: T): T {
    if (!jsonStr) return defaultValue;
    try {
        const parsed = JSON.parse(jsonStr);
        if (Array.isArray(defaultValue) && (!Array.isArray(parsed) || parsed.length === 0)) {
            return defaultValue;
        }
        return parsed;
    } catch {
        return defaultValue;
    }
}

export const SiteContentControlPanel: React.FC = () => {
    const { t } = useTranslation();
    const [subTab, setSubTab] = useState<'contact' | 'hero' | 'residences' | 'about' | 'locations' | 'news' | 'seo'>('hero');
    const [settings, setSettings] = useState<Record<string, string>>({});
    const [initialSettings, setInitialSettings] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Hero images local state
    const [heroImages, setHeroImages] = useState<string[]>(DEFAULT_HERO_SLIDES);

    // Media picker dialog target
    const [mediaPickerTarget, setMediaPickerTarget] = useState<'hero' | 'residences' | 'about' | 'aboutStory' | 'locations' | 'article' | null>(null);

    // News articles local state
    const [articles, setArticles] = useState<SiteArticle[]>([]);
    const [editingArticle, setEditingArticle] = useState<SiteArticle | null>(null);
    const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);

    // Locations local state
    const [locations, setLocations] = useState<LocationItem[]>([]);

    // About section quotes dynamic state (Homepage)
    const [aboutQuotes, setAboutQuotes] = useState<AboutQuote[]>(DEFAULT_ABOUT_QUOTES);

    // About page pillars & specs dynamic state (/about page)
    const [aboutPillars, setAboutPillars] = useState<AboutPillar[]>(DEFAULT_ABOUT_PILLARS);
    const [aboutProgramSpecs, setAboutProgramSpecs] = useState<AboutProgramSpec[]>(DEFAULT_ABOUT_PROGRAM_SPECS);

    useEffect(() => {
        let isMounted = true;
        siteSettingsService.getAdminSettings()
            .then(data => {
                if (!isMounted) return;
                setSettings(data);
                setInitialSettings(data);
                setHeroImages(parseJsonOrDefault(data['Home.HeroImagesJson'], DEFAULT_HERO_SLIDES));
                setArticles(parseJsonOrDefault(data['News.ArticlesJson'], []));
                setLocations(parseJsonOrDefault(data['Locations.ItemsJson'], []));
                setAboutQuotes(parseJsonOrDefault(data['Home.AboutQuotesJson'], DEFAULT_ABOUT_QUOTES));
                setAboutPillars(parseJsonOrDefault(data['About.PillarsJson'], DEFAULT_ABOUT_PILLARS));
                setAboutProgramSpecs(parseJsonOrDefault(data['About.ProgramSpecsJson'], DEFAULT_ABOUT_PROGRAM_SPECS));
                setIsLoading(false);
            })
            .catch(() => {
                if (!isMounted) return;
                setStatusMessage({ type: 'error', text: t('siteContent.loadError') });
                setIsLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [t]);

    const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);
    const uiLanguage = useLanguageStore((s) => s.language);
    const [editLang, setEditLang] = useState<SupportedLang>(() =>
        enabledLanguages.includes(uiLanguage) ? uiLanguage : (enabledLanguages[0] || 'en')
    );

    useEffect(() => {
        if (enabledLanguages.includes(uiLanguage)) {
            setEditLang(uiLanguage);
        }
    }, [uiLanguage, enabledLanguages]);

    const safeEditLang = resolveActiveEditLang(editLang, enabledLanguages);
    const scopedSettings = React.useMemo(
        () => buildScopedSettingsView(settings, safeEditLang),
        [settings, safeEditLang]
    );

    const handleFieldChange = (key: string, value: string) => {
        setSettings(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const handleScopedFieldChange = (key: string, value: string) => {
        if (NON_LOCALIZED_SETTING_KEYS.has(key)) {
            handleFieldChange(key, value);
            return;
        }
        setSettings(prev => applyAdminLocalizedFieldChange(prev, key, safeEditLang, value));
    };

    const handleSave = async () => {
        setIsSaving(true);
        setStatusMessage(null);
        try {
            const payload = {
                ...settings,
                'Home.HeroImagesJson': JSON.stringify(heroImages),
                'News.ArticlesJson': JSON.stringify(articles),
                'Locations.ItemsJson': JSON.stringify(locations),
                'Home.AboutQuotesJson': JSON.stringify(aboutQuotes),
                'About.PillarsJson': JSON.stringify(aboutPillars),
                'About.ProgramSpecsJson': JSON.stringify(aboutProgramSpecs)
            };
            await siteSettingsService.updateAdminSettings(payload);
            setInitialSettings(payload);
            invalidatePublicSettingsCache();
            setStatusMessage({ type: 'success', text: t('siteContent.savedSuccess') });
            setTimeout(() => setStatusMessage(null), 4000);
        } catch (err: unknown) {
            let detail = t('siteContent.saveError');
            if (axios.isAxiosError(err)) {
                const status = err.response?.status;
                const problem = err.response?.data as { detail?: string; title?: string; message?: string } | undefined;
                if (status === 403) {
                    detail = t('siteContent.error403');
                } else if (status === 413) {
                    detail = t('siteContent.error413');
                } else if (problem?.detail || problem?.message) {
                    detail = problem.detail || problem.message || detail;
                } else if (!err.response) {
                    detail = t('siteContent.errorNetwork');
                }
            }
            setStatusMessage({ type: 'error', text: detail });
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = () => {
        setSettings(initialSettings);
        setHeroImages(parseJsonOrDefault(initialSettings['Home.HeroImagesJson'], DEFAULT_HERO_SLIDES));
        setArticles(parseJsonOrDefault(initialSettings['News.ArticlesJson'], []));
        setLocations(parseJsonOrDefault(initialSettings['Locations.ItemsJson'], []));
        setAboutQuotes(parseJsonOrDefault(initialSettings['Home.AboutQuotesJson'], DEFAULT_ABOUT_QUOTES));
        setAboutPillars(parseJsonOrDefault(initialSettings['About.PillarsJson'], DEFAULT_ABOUT_PILLARS));
        setAboutProgramSpecs(parseJsonOrDefault(initialSettings['About.ProgramSpecsJson'], DEFAULT_ABOUT_PROGRAM_SPECS));
        setStatusMessage({ type: 'success', text: t('siteContent.resetSuccess') });
        setTimeout(() => setStatusMessage(null), 3000);
    };

    const isDirty = useMemo(() => {
        return JSON.stringify(settings) !== JSON.stringify(initialSettings) ||
            JSON.stringify(heroImages) !== (initialSettings['Home.HeroImagesJson'] || JSON.stringify(DEFAULT_HERO_SLIDES)) ||
            JSON.stringify(articles) !== (initialSettings['News.ArticlesJson'] || '[]') ||
            JSON.stringify(locations) !== (initialSettings['Locations.ItemsJson'] || '[]') ||
            JSON.stringify(aboutQuotes) !== (initialSettings['Home.AboutQuotesJson'] || JSON.stringify(DEFAULT_ABOUT_QUOTES)) ||
            JSON.stringify(aboutPillars) !== (initialSettings['About.PillarsJson'] || JSON.stringify(DEFAULT_ABOUT_PILLARS)) ||
            JSON.stringify(aboutProgramSpecs) !== (initialSettings['About.ProgramSpecsJson'] || JSON.stringify(DEFAULT_ABOUT_PROGRAM_SPECS));
    }, [settings, initialSettings, heroImages, articles, locations, aboutQuotes, aboutPillars, aboutProgramSpecs]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-16">
                <div className="w-8 h-8 rounded-full border-2 border-secondary border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            {/* Top Toolbar */}
            <div className="bg-card border border-border-subtle rounded-2xl p-4 md:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-heading font-bold text-text-heading flex items-center gap-2">
                        <Globe className="w-5 h-5 text-secondary" />
                        {t('siteContent.controlPanelTitle')}
                    </h2>
                    <p className="text-xs text-text-caption mt-1">
                        {t('siteContent.controlPanelSubtitle')}
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={!isDirty || isSaving}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-text-body hover:bg-state-hover rounded-lg transition-colors disabled:opacity-40"
                    >
                        <RotateCcw className="w-4 h-4" />
                        {t('siteContent.reset')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={!isDirty || isSaving}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg transition-all shadow-glow disabled:opacity-50"
                    >
                        {isSaving ? (
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )}
                        {t('siteContent.saveChanges')}
                    </button>
                </div>
            </div>

            {/* Notification Banner */}
            {statusMessage && (
                <div
                    className={`p-4 rounded-xl flex items-center gap-3 text-sm animate-fade-in ${
                        statusMessage.type === 'success'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : 'bg-destructive/10 text-destructive border border-destructive/20'
                    }`}
                >
                    {statusMessage.type === 'success' ? (
                        <Check className="w-5 h-5 shrink-0" />
                    ) : (
                        <AlertCircle className="w-5 h-5 shrink-0" />
                    )}
                    <span>{statusMessage.text}</span>
                </div>
            )}

            {/* Sub-tabs Navigation & Live Public Preview */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-card border border-border/60 rounded-2xl p-2.5 shadow-sm">
                <nav className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap gap-1.5" aria-label={t('siteContent.controlPanelTitle')}>
                    {[
                        { id: 'contact', label: t('siteContent.contactTab'), icon: Phone },
                        { id: 'hero', label: t('siteContent.heroTab'), icon: Sparkles },
                        { id: 'residences', label: t('siteContent.catalogTab'), icon: Home },
                        { id: 'about', label: t('siteContent.aboutTab'), icon: Building2 },
                        { id: 'locations', label: t('siteContent.locationsTab'), icon: MapPin },
                        { id: 'news', label: t('siteContent.newsTab'), icon: Newspaper },
                        { id: 'seo', label: t('siteContent.seoTab'), icon: Search },
                    ].map(tab => {
                        const Icon = tab.icon;
                        const active = subTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setSubTab(tab.id as typeof subTab)}
                                className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 text-xs font-semibold rounded-xl transition-all select-none cursor-pointer ${
                                    active
                                        ? 'text-primary-foreground bg-primary shadow-sm shadow-primary/25 font-bold'
                                        : 'text-text-caption hover:text-text-heading hover:bg-surface-raised'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{tab.label}</span>
                            </button>
                        );
                    })}
                </nav>
                <a
                    href={TAB_PREVIEW_KEYS[subTab]?.path || '/'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-secondary hover:text-secondary-foreground hover:bg-secondary/15 rounded-xl transition-all border border-secondary/30 shrink-0 self-center lg:self-auto"
                    title={t('siteContent.openPreviewTooltip')}
                >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t(TAB_PREVIEW_KEYS[subTab]?.key || 'siteContent.previews.hero')}</span>
                </a>
            </div>

            {/* Active-Language Editing Bar */}
            <div className="bg-surface-raised/60 border border-border/50 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <ActiveLanguageTabs
                    activeLang={safeEditLang}
                    onChange={setEditLang}
                />
                <span className="text-[11px] text-text-caption">
                    {t('siteContent.editingHint')}
                </span>
            </div>

            {/* Active Tab Panel */}
            <div dir={safeEditLang === 'ar' ? 'rtl' : 'ltr'} className="space-y-6">
            {subTab === 'contact' && (
                <ContactTab
                    settings={scopedSettings}
                    onFieldChange={handleScopedFieldChange}
                    editLang={safeEditLang}
                />
            )}

            {subTab === 'hero' && (
                <HeroTab
                    settings={scopedSettings}
                    onFieldChange={handleScopedFieldChange}
                    editLang={safeEditLang}
                    heroImages={heroImages}
                    setHeroImages={setHeroImages}
                    aboutQuotes={aboutQuotes}
                    setAboutQuotes={setAboutQuotes}
                    onOpenMediaPicker={target => setMediaPickerTarget(target)}
                    defaultHeroSlides={DEFAULT_HERO_SLIDES}
                    defaultAboutQuotes={DEFAULT_ABOUT_QUOTES}
                />
            )}

            {subTab === 'residences' && (
                <ResidencesTab
                    settings={scopedSettings}
                    onFieldChange={handleScopedFieldChange}
                    editLang={safeEditLang}
                    onOpenMediaPicker={target => setMediaPickerTarget(target)}
                />
            )}

            {subTab === 'about' && (
                <AboutTab
                    settings={scopedSettings}
                    onFieldChange={handleScopedFieldChange}
                    editLang={safeEditLang}
                    onNavigateToHero={() => setSubTab('hero')}
                    onOpenMediaPicker={() => setMediaPickerTarget('aboutStory')}
                    pillars={aboutPillars}
                    setPillars={setAboutPillars}
                    specs={aboutProgramSpecs}
                    setSpecs={setAboutProgramSpecs}
                />
            )}

            {subTab === 'locations' && (
                <LocationsTab
                    settings={scopedSettings}
                    onFieldChange={handleScopedFieldChange}
                    editLang={safeEditLang}
                    locations={locations}
                    setLocations={setLocations}
                    onOpenMediaPicker={target => setMediaPickerTarget(target)}
                />
            )}

            {subTab === 'news' && (
                <NewsTab
                    editLang={safeEditLang}
                    articles={articles}
                    setArticles={setArticles}
                    editingArticle={editingArticle}
                    setEditingArticle={setEditingArticle}
                    isModalOpen={isArticleModalOpen}
                    setIsModalOpen={setIsArticleModalOpen}
                    onOpenMediaPicker={() => setMediaPickerTarget('article')}
                    onSave={handleSave}
                    isSaving={isSaving}
                    isDirty={isDirty}
                />
            )}

            {subTab === 'seo' && (
                <SeoTab
                    settings={scopedSettings}
                    onFieldChange={handleScopedFieldChange}
                    editLang={safeEditLang}
                />
            )}
            </div>

            {/* MediaSelectDialog for Hero, About, Locations, or Article images */}
            <MediaSelectDialog
                isOpen={mediaPickerTarget !== null}
                onClose={() => setMediaPickerTarget(null)}
                multiple={mediaPickerTarget === 'hero'}
                onSelect={(assets: MediaAsset[]) => {
                    if (!assets || assets.length === 0) return;
                    const urls = assets.map(a => a.isExternal ? a.path : `/api/media/${a.id}/stream`);
                    if (mediaPickerTarget === 'hero') {
                        setHeroImages(prev => [...prev, ...urls]);
                    } else if (mediaPickerTarget === 'residences') {
                        handleFieldChange('Residences.HeroImage', urls[0]);
                    } else if (mediaPickerTarget === 'about') {
                        handleFieldChange('Home.AboutImageUrl', urls[0]);
                    } else if (mediaPickerTarget === 'aboutStory') {
                        handleFieldChange('About.StoryImageUrl', urls[0]);
                    } else if (mediaPickerTarget === 'locations') {
                        handleFieldChange('Locations.ImageUrl', urls[0]);
                    } else if (mediaPickerTarget === 'article' && editingArticle) {
                        setEditingArticle({ ...editingArticle, imageUrl: urls[0] });
                    }
                    setMediaPickerTarget(null);
                }}
            />

            {/* Floating Unsaved Changes Notification & Action Bar */}
            {isDirty && (
                <div className="fixed bottom-6 right-6 z-40 bg-surface-raised/95 backdrop-blur-md border border-secondary/40 rounded-2xl p-3 sm:p-4 shadow-2xl flex items-center gap-3 sm:gap-4 animate-fade-in">
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse" />
                        <span className="text-xs font-semibold text-text-heading hidden sm:inline">{t('siteContent.unsavedChanges')}</span>
                    </div>
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSaving}
                        className="text-xs text-text-caption hover:text-text-heading transition-colors"
                    >
                        {t('siteContent.cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-secondary text-secondary-foreground hover:brightness-110 shadow-sm transition-all disabled:opacity-50"
                    >
                        {isSaving ? t('siteContent.saving') : t('siteContent.saveAll')}
                    </button>
                </div>
            )}
        </div>
    );
};
