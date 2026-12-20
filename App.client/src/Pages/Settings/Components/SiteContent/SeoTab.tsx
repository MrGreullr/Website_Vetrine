import React, { useState } from 'react';
import { Globe, Plus, X, Sparkles, MapPin, Tag, Star, Search, Link2, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLang } from '@/stores/language.store';

interface SeoTabProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
}

const PRESET_KEYWORDS = [
    'Enterprise Architecture',
    'Modular Solutions',
    'Cloud Native Platform',
    'Scalable SaaS Systems',
    'Clean Architecture',
    'High Availability Infrastructure',
];

const ROUTE_OVERRIDE_KEYS = [
    { keyTitle: 'seoTitleHome', keyDesc: 'seoDescHome', i18nKey: 'siteContent.seo.routes.home' },
    { keyTitle: 'seoTitleCatalog', keyDesc: 'seoDescCatalog', i18nKey: 'siteContent.seo.routes.catalog' },
    { keyTitle: 'seoTitleAbout', keyDesc: 'seoDescAbout', i18nKey: 'siteContent.seo.routes.about' },
    { keyTitle: 'seoTitleActualites', keyDesc: 'seoDescActualites', i18nKey: 'siteContent.seo.routes.news' },
    { keyTitle: 'seoTitleContact', keyDesc: 'seoDescContact', i18nKey: 'siteContent.seo.routes.contact' },
];

export const SeoTab: React.FC<SeoTabProps> = ({ settings, onFieldChange }) => {
    const { t } = useTranslation();
    const [newKeyword, setNewKeyword] = useState('');
    const [newRegion, setNewRegion] = useState('');
    const [newAlias, setNewAlias] = useState('');

    const parseList = (key: string, fallback: string[]): string[] => {
        const raw = settings[key];
        if (!raw || !raw.trim()) return fallback;
        return raw.split(',').map(s => s.trim()).filter(Boolean);
    };

    const keywords = parseList('seoGlobalKeywords', [
        'Enterprise Platform',
        'Modular Showcase',
        'Clean Architecture',
    ]);

    const regions = parseList('seoFocusNeighborhoods', [
        'Global Cloud',
        'Europe & MENA',
        'North America',
    ]);

    const aliases = parseList('seoBrandAliases', []);

    const addTag = (key: string, current: string[], value: string, clear: () => void) => {
        const clean = value.trim();
        if (!clean) return;
        if (!current.some(item => item.toLowerCase() === clean.toLowerCase())) {
            onFieldChange(key, [...current, clean].join(', '));
        }
        clear();
    };

    const removeTag = (key: string, current: string[], index: number) => {
        onFieldChange(key, current.filter((_, i) => i !== index).join(', '));
    };

    return (
        <div className="space-y-6">
            {/* Explanation Banner */}
            <div className="bg-primary/10 border border-primary/30 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                <Search className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-text-body leading-relaxed space-y-1">
                    <p className="font-bold text-text-heading uppercase tracking-wider">
                        {t('siteContent.seo.bannerTitle')}
                    </p>
                    <p>
                        {t('siteContent.seo.bannerDesc')}
                    </p>
                </div>
            </div>

            {/* Domain Base URL & Search Console Verification */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-card border border-border-subtle rounded-2xl p-5 space-y-2.5">
                    <label className="text-xs font-bold text-text-heading uppercase tracking-wider flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-primary" />
                        {t('siteContent.seo.baseUrlLabel')}
                    </label>
                    <input
                        type="url"
                        value={settings['seoBaseUrl'] || ''}
                        onChange={(e) => onFieldChange('seoBaseUrl', e.target.value)}
                        placeholder={t('siteContent.seo.baseUrlPlaceholder')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border-subtle bg-background text-xs font-mono text-text-heading"
                    />
                    <p className="text-[11px] text-text-caption">
                        {t('siteContent.seo.baseUrlHelp')}
                    </p>
                </div>

                <div className="bg-card border border-border-subtle rounded-2xl p-5 space-y-2.5">
                    <label className="text-xs font-bold text-text-heading uppercase tracking-wider flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-primary" />
                        {t('siteContent.seo.verificationLabel')}
                    </label>
                    <input
                        type="text"
                        value={settings['seoGoogleVerification'] || ''}
                        onChange={(e) => onFieldChange('seoGoogleVerification', e.target.value)}
                        placeholder={t('siteContent.seo.verificationPlaceholder')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border-subtle bg-background text-xs font-mono text-text-heading"
                    />
                    <p className="text-[11px] text-text-caption">
                        {t('siteContent.seo.verificationHelp')}
                    </p>
                </div>
            </div>

            {/* 1. Global SEO Keywords */}
            <div className="bg-card border border-border-subtle rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-text-heading uppercase tracking-wider flex items-center gap-2">
                        <Tag className="w-4 h-4 text-primary" />
                        {t('siteContent.seo.keywordsTitle')}
                    </h3>
                    <span className="text-[11px] font-mono text-text-caption">{t('siteContent.seo.activeCount', { count: keywords.length })}</span>
                </div>

                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newKeyword}
                        onChange={(e) => setNewKeyword(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                addTag('seoGlobalKeywords', keywords, newKeyword, () => setNewKeyword(''));
                            }
                        }}
                        placeholder={t('siteContent.seo.keywordsPlaceholder')}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-border-subtle bg-background text-sm text-text-heading focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                    <button
                        type="button"
                        onClick={() => addTag('seoGlobalKeywords', keywords, newKeyword, () => setNewKeyword(''))}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        {t('siteContent.seo.addBtn')}
                    </button>
                </div>

                <div className="flex flex-wrap gap-2">
                    {keywords.map((kw, idx) => (
                        <span
                            key={kw}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-surface-raised border border-primary/35 text-text-heading"
                        >
                            <span>{kw}</span>
                            <button
                                type="button"
                                onClick={() => removeTag('seoGlobalKeywords', keywords, idx)}
                                className="text-text-caption hover:text-destructive transition-colors cursor-pointer"
                                aria-label={`${t('siteContent.common.delete')} ${kw}`}
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </span>
                    ))}
                </div>

                <div className="pt-2 border-t border-border-subtle/50 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-text-caption flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        {t('siteContent.seo.suggestionsLabel')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {PRESET_KEYWORDS.filter(p => !keywords.some(k => k.toLowerCase() === p.toLowerCase())).map(preset => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => addTag('seoGlobalKeywords', keywords, preset, () => undefined)}
                                className="px-2.5 py-1 rounded-lg text-[11px] bg-surface border border-border-subtle text-text-caption hover:text-text-heading hover:border-primary/50 transition-colors cursor-pointer"
                            >
                                + {preset}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 2. Target Regions & Brand Aliases */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-card border border-border-subtle rounded-2xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-text-heading uppercase tracking-wider flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary" />
                        {t('siteContent.seo.regionsTitle')}
                    </h3>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newRegion}
                            onChange={(e) => setNewRegion(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addTag('seoFocusNeighborhoods', regions, newRegion, () => setNewRegion(''));
                                }
                            }}
                            placeholder={t('siteContent.seo.regionsPlaceholder')}
                            className="flex-1 px-3 py-2 rounded-xl border border-border-subtle bg-background text-sm text-text-heading"
                        />
                        <button
                            type="button"
                            onClick={() => addTag('seoFocusNeighborhoods', regions, newRegion, () => setNewRegion(''))}
                            className="px-3.5 py-2 rounded-xl bg-primary/15 text-primary border border-primary/30 text-xs font-bold cursor-pointer"
                        >
                            +
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {regions.map((r, idx) => (
                            <span key={r} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-surface-raised border border-border-subtle text-text-body">
                                {r}
                                <button type="button" onClick={() => removeTag('seoFocusNeighborhoods', regions, idx)} className="hover:text-destructive cursor-pointer">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                <div className="bg-card border border-border-subtle rounded-2xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-text-heading uppercase tracking-wider flex items-center gap-2">
                        <Globe className="w-4 h-4 text-primary" />
                        {t('siteContent.seo.aliasesTitle')}
                    </h3>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newAlias}
                            onChange={(e) => setNewAlias(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addTag('seoBrandAliases', aliases, newAlias, () => setNewAlias(''));
                                }
                            }}
                            placeholder={t('siteContent.seo.aliasesPlaceholder')}
                            className="flex-1 px-3 py-2 rounded-xl border border-border-subtle bg-background text-sm text-text-heading"
                        />
                        <button
                            type="button"
                            onClick={() => addTag('seoBrandAliases', aliases, newAlias, () => setNewAlias(''))}
                            className="px-3.5 py-2 rounded-xl bg-primary/15 text-primary border border-primary/30 text-xs font-bold cursor-pointer"
                        >
                            +
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {aliases.map((a, idx) => (
                            <span key={a} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-surface-raised border border-border-subtle text-text-body">
                                {a}
                                <button type="button" onClick={() => removeTag('seoBrandAliases', aliases, idx)} className="hover:text-destructive cursor-pointer">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* 3. Review / Feedback Link */}
            <div className="bg-card border border-border-subtle rounded-2xl p-5 space-y-3">
                <label className="text-xs font-bold text-text-heading uppercase tracking-wider flex items-center gap-2">
                    <Star className="w-4 h-4 text-primary" />
                    {t('siteContent.seo.reviewsLabel')}
                </label>
                <input
                    type="url"
                    value={settings['seoGoogleReviewUrl'] || ''}
                    onChange={(e) => onFieldChange('seoGoogleReviewUrl', e.target.value)}
                    placeholder="https://g.page/r/..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border-subtle bg-background text-sm text-text-heading"
                />
            </div>

            {/* 4. Per-Route SERP Title & Meta Description Overrides */}
            <div className="bg-card border border-border-subtle rounded-2xl p-5 sm:p-6 space-y-5">
                <h3 className="text-sm font-bold text-text-heading uppercase tracking-wider">
                    {t('siteContent.seo.routeOverridesTitle')}
                </h3>
                <div className="space-y-4">
                    {ROUTE_OVERRIDE_KEYS.map(r => {
                        const titleVal = settings[r.keyTitle] || '';
                        const descVal = settings[r.keyDesc] || '';
                        return (
                            <div key={r.keyTitle} className="p-4 rounded-xl bg-surface/60 border border-border-subtle space-y-3">
                                <div className="text-xs font-bold text-primary uppercase tracking-wider">{t(r.i18nKey)}</div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                        <div className="flex justify-between text-[11px] text-text-caption mb-1">
                                            <span>{t('siteContent.seo.serpTitleLabel')}</span>
                                            <span className={titleVal.length > 65 ? 'text-amber-500 font-semibold' : ''}>{titleVal.length} {t('siteContent.seo.charsUnit')}</span>
                                        </div>
                                        <input
                                            type="text"
                                            value={titleVal}
                                            onChange={(e) => onFieldChange(r.keyTitle, e.target.value)}
                                            placeholder={t('siteContent.seo.serpTitlePlaceholder')}
                                            className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-background text-xs text-text-heading"
                                        />
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-[11px] text-text-caption mb-1">
                                            <span>{t('siteContent.seo.metaDescLabel')}</span>
                                            <span className={descVal.length > 165 ? 'text-amber-500 font-semibold' : ''}>{descVal.length} {t('siteContent.seo.charsUnit')}</span>
                                        </div>
                                        <input
                                            type="text"
                                            value={descVal}
                                            onChange={(e) => onFieldChange(r.keyDesc, e.target.value)}
                                            placeholder={t('siteContent.seo.metaDescPlaceholder')}
                                            className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-background text-xs text-text-heading"
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default SeoTab;
