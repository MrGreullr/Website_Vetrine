import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ShieldCheck,
  Layers,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  MessageSquare
} from 'lucide-react';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import type { CatalogItemSummaryDto } from '@/features/catalog/types/catalog.type';
import { useDialogStore } from '@/stores/dialog.store';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { PromoBadge } from '@/components/common/PromoBadge';
import { getResponsiveMediaUrl, getResponsiveSrcSet } from '@/utils/mediaUrl';
import { useLanguageStore } from '@/stores/language.store';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const { heroInfo, companyInfo, regionalInfo, seoInfo, campaignInfo } = useSiteSettings();
  const [featuredItems, setFeaturedItems] = useState<CatalogItemSummaryDto[]>([]);

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const items = await CatalogService.getFeaturedItems(3);
        setFeaturedItems(items);
      } catch (err) {
        console.error('Failed to load featured catalog items:', err);
      }
    };
    loadFeatured();
  }, [language]);

  const headline = heroInfo.headline || 'Architectural Software & Enterprise Showcase.';
  const subtitle = heroInfo.subtitle || 'Built with .NET 9 Clean Architecture and React 19, delivering exceptional performance, modularity, and production-grade security.';

  return (
    <div className="flex flex-col w-full bg-background overflow-hidden min-h-screen text-text-body">
      <SeoHelmet
        meta={seoConfig.home({
          brandName: companyInfo.name,
          baseUrl: seoInfo.baseUrl,
          phone: companyInfo.phone,
          email: companyInfo.email,
          address: companyInfo.address,
          currency: regionalInfo.currency,
          aliases: seoInfo.brandAliases,
          focusRegions: seoInfo.focusRegions,
          knowsAbout: seoInfo.globalKeywords,
          customTitle: seoInfo.routes.homeTitle,
          customDescription: seoInfo.routes.homeDesc,
          globalKeywords: seoInfo.globalKeywords,
          googleVerification: seoInfo.googleVerification,
        })}
      />

      {/* 1. CINEMATIC HERO SECTION WITH AMBIENT LIGHTING */}
      <section className="relative min-h-[85vh] flex items-center justify-center pt-24 pb-20 px-6 sm:px-12 border-b border-border/30 overflow-hidden">
        {/* Semantic Eager LCP Visual Backdrop */}
        <img
          src={getResponsiveMediaUrl(heroInfo.heroImages?.[0] || featuredItems[0]?.heroImageUrl || '/hero-residence-placeholder.webp', 1200)}
          srcSet={getResponsiveSrcSet(heroInfo.heroImages?.[0] || featuredItems[0]?.heroImageUrl)}
          sizes="100vw"
          alt={headline}
          width={1600}
          height={900}
          fetchPriority="high"
          loading="eager"
          decoding="sync"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-15 dark:opacity-20 pointer-events-none select-none"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        {/* Subtle Ambient Radial Lighting Falloff */}
        <div 
          aria-hidden="true" 
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-primary/10 rounded-full blur-[140px] pointer-events-none" 
        />
        <div 
          aria-hidden="true" 
          className="absolute -bottom-20 right-10 w-[500px] h-[400px] bg-secondary/10 rounded-full blur-[120px] pointer-events-none" 
        />

        <div className="max-w-5xl mx-auto text-center space-y-8 relative z-10 animate-in fade-in duration-700">
          {/* Majestic Hero Headline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-sans font-bold tracking-tight text-text-heading leading-[1.08] max-w-4xl mx-auto">
            {headline}
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-text-caption max-w-2xl mx-auto leading-relaxed font-normal">
            {subtitle}
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/catalog"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer group"
            >
              <span>{t('hero.exploreCatalog', 'Explore Catalog')}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <button
              type="button"
              onClick={() => useDialogStore.getState().openContact()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-border bg-surface-raised hover:bg-surface text-text-heading font-semibold text-sm transition-all active:scale-95 cursor-pointer shadow-xs"
            >
              <MessageSquare className="w-4 h-4 text-primary" />
              <span>{t('hero.contactUs', 'Contact Request')}</span>
            </button>
          </div>

          {/* Trust Guarantees */}
          <div className="pt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-mono text-text-caption">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span>{t('hero.trust1', 'Clean Architecture')}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span>{t('hero.trust2', 'React 19 & Tailwind v4')}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span>{t('hero.trust3', 'Multi-Tenant & RBAC Ready')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ASYMMETRIC BENTO SHOWCASE (FEATURED CATALOG ITEMS) */}
      <section className="py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/30 pb-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-primary font-semibold mb-1">
              {t('homeShowcase.eyebrow', 'Flagship Showcase • Variants & Specifications')}
            </div>
            <h2 className="text-3xl font-bold text-text-heading">{t('homeShowcase.title', 'Solutions & Implementations')}</h2>
          </div>

          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline group font-mono"
          >
            <span>{t('projects.viewAll', 'View full catalog')}</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredItems.map((item, idx) => {
            const isFeaturedLarge = idx === 0;
            const detailUrl = `/catalog/${item.slug || item.id}`;
            return (
              <article
                key={item.id}
                className={`group relative rounded-2xl border border-border/50 bg-surface-raised overflow-hidden flex flex-col justify-between transition-all duration-300 hover:border-primary/50 hover:shadow-xl cursor-pointer ${
                  isFeaturedLarge ? 'md:col-span-2 md:row-span-1' : ''
                }`}
              >
                <Link
                  to={detailUrl}
                  aria-label={item.name}
                  className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
                />
                {/* Media Image */}
                <div className={`w-full overflow-hidden relative bg-black/40 ${isFeaturedLarge ? 'h-64 sm:h-80' : 'h-56'}`}>
                  <img
                    src={getResponsiveMediaUrl(item.heroImageUrl || '/hero-residence-placeholder.webp', 800)}
                    srcSet={getResponsiveSrcSet(item.heroImageUrl)}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    alt={item.name}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${(item.heroImageUrl || '').endsWith('.svg') ? 'object-contain p-8' : 'object-cover'} group-hover:scale-105 transition-transform duration-500`}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/hero-residence-placeholder.webp';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
                  
                  {/* Category & Promo Pills */}
                  <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-background/80 backdrop-blur-md text-text-heading border border-white/10 shadow-sm">
                      {item.location || item.developer || t('homeShowcase.showcasePill', 'Showcase')}
                    </span>
                    {item.hasDiscount && (
                      <PromoBadge text={campaignInfo.getEffectiveOfferName(item.discountText)} size="sm" />
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-text-heading group-hover:text-primary transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs text-text-caption line-clamp-2 mt-1.5 leading-relaxed">
                      {item.shortDescription || t('homeShowcase.itemFallbackDesc', 'Reference specifications and modular architecture.')}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border/30 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-text-caption">
                      {t('projects.unitsAvailable', { count: item.totalUnits || 0 })}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary group-hover:underline">
                      <span>{t('projects.explore', 'Explore')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. NUMBERED VALUE PILLARS */}
      <section className="py-20 bg-surface border-y border-border/30">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              {t('homePillars.eyebrow', 'Standards & Commitments')}
            </span>
            <h2 className="text-3xl font-bold text-text-heading">{t('homePillars.title', 'Core Platform Foundations')}</h2>
            <p className="text-xs text-text-caption leading-relaxed">
              {t('homePillars.subtitle', 'Engineered around maintainability, strict domain agnosticism, and native performance.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: t('homePillars.pillar1Title', 'Decoupled Clean Architecture'),
                desc: t('homePillars.pillar1Desc', 'Strict separation of domain entities, EF Core persistence, and presentation layers for effortless scalability.'),
                icon: Layers
              },
              {
                num: '02',
                title: t('homePillars.pillar2Title', 'Rigorous Governance & Security'),
                desc: t('homePillars.pillar2Desc', 'Role and permission-based access control (RBAC), rotating JWT tokens, and persistent outbox audit logs.'),
                icon: ShieldCheck
              },
              {
                num: '03',
                title: t('homePillars.pillar3Title', 'Reactive React 19 Experience'),
                desc: t('homePillars.pillar3Desc', 'Modern, accessible user interface powered by Tailwind CSS v4, unified state stores, and fluid theming.'),
                icon: Sparkles
              }
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.num}
                  className="p-8 rounded-2xl border border-border/50 bg-surface-raised space-y-4 hover:border-primary/40 transition-all shadow-xs group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-mono font-bold text-primary/40 group-hover:text-primary transition-colors">
                      {pillar.num}
                    </span>
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-base font-bold text-text-heading">{pillar.title}</h3>
                  <p className="text-xs text-text-caption leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. DYNAMIC KPI METRICS STRIP */}
      <section className="py-16 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { label: t('homeMetrics.years', 'Years of Excellence'), value: heroInfo.statsYears || '10+' },
            { label: t('homeMetrics.solutions', 'Solutions Deployed'), value: heroInfo.statsProjects || '25+' },
            { label: t('homeMetrics.regions', 'Cloud Regions'), value: heroInfo.statsWilayas || '100%' },
            { label: t('homeMetrics.uptime', 'Uptime SLA'), value: heroInfo.statsQuality || '99.9%' },
          ].map((stat, idx) => (
            <div key={idx} className="p-6 rounded-2xl border border-border/40 bg-surface-raised/60">
              <div className="text-3xl sm:text-4xl font-bold font-mono text-primary mb-1">
                {stat.value}
              </div>
              <div className="text-xs text-text-caption font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. INTERACTIVE CONVERSION BANNER */}
      <section className="py-20 px-6 sm:px-12 max-w-6xl mx-auto w-full">
        <div className="relative p-8 sm:p-14 rounded-3xl border border-primary/30 bg-gradient-to-br from-surface-raised to-surface overflow-hidden text-center space-y-6 shadow-2xl">
          <div 
            aria-hidden="true" 
            className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" 
          />

          <h2 className="text-3xl sm:text-4xl font-bold text-text-heading max-w-2xl mx-auto">
            {t('homeCta.title', 'Ready to Launch Your Enterprise Showcase?')}
          </h2>
          <p className="text-xs sm:text-sm text-text-caption max-w-xl mx-auto leading-relaxed">
            {t('homeCta.desc', 'Explore our flagship modules, tailor configuration to your brand identity, and connect directly with our engineering team.')}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => useDialogStore.getState().openContact()}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              {t('homeCta.contactBtn', 'Get in Touch')}
            </button>
            <Link
              to="/catalog"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-border/60 hover:bg-surface text-text-heading font-medium text-sm transition-all"
            >
              {t('homeCta.exploreBtn', 'Explore Solutions')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
