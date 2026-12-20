import React from 'react';
import { Calendar, ArrowRight, Sparkles, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { SiteArticle } from '@/features/settings/siteSettings.service';
import { LazyImage } from '@/components/common/LazyImage';
import { PromoBadge } from '@/components/common/PromoBadge';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

interface ActualitesFeaturedCardProps {
    article: SiteArticle;
    onReadArticle: (article: SiteArticle) => void;
}

export const ActualitesFeaturedCard: React.FC<ActualitesFeaturedCardProps> = ({
    article,
    onReadArticle
}) => {
    const { t } = useTranslation();
    const { campaignInfo } = useSiteSettings();
    const cleanSummary = article.summary || '';
    const isPromo = Boolean(article.hasDiscountBadge);

    return (
        <div
            className="group relative bg-surface-raised border border-border/50 hover:border-primary/60 rounded-3xl overflow-hidden shadow-xl transition-all duration-300 cursor-pointer mb-12"
            onClick={() => onReadArticle(article)}
        >
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Visual Left Column */}
                <div className={`lg:col-span-7 relative min-h-[340px] lg:min-h-[420px] overflow-hidden ${isPromo ? 'bg-zinc-950' : 'bg-muted'}`}>
                    <LazyImage
                        src={article.imageUrl}
                        alt={article.title}
                        containerClassName="w-full h-full"
                        imgClassName={`${isPromo ? 'object-contain' : 'object-cover'} group-hover:scale-[1.03] transition-transform duration-700`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                    <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                        <span className="px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-zinc-950/90 text-primary border border-primary/40 backdrop-blur-md shadow-md flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            {t('actualitesPage.featuredBadge', { category: article.category })}
                        </span>
                        {article.hasDiscountBadge && (
                            <PromoBadge text={campaignInfo.getEffectiveOfferName(article.discountBadgeText)} size="md" />
                        )}
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white/90 text-xs font-mono">
                        <span className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20">
                            <Calendar className="w-3.5 h-3.5 text-primary" />
                            {article.date}
                        </span>
                        <span className="text-primary font-bold hidden sm:inline">
                            {t('actualitesPage.officialRelease')}
                        </span>
                    </div>
                </div>

                {/* Narrative Right Column */}
                <div className="lg:col-span-5 p-7 sm:p-9 lg:p-12 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                            <Layers className="w-3.5 h-3.5" />
                            <span>{t('actualitesPage.platformPublication')}</span>
                        </div>

                        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-text-heading group-hover:text-primary transition-colors leading-tight">
                            {article.title}
                        </h2>

                        <p className="text-sm sm:text-base text-text-body font-light leading-relaxed line-clamp-4">
                            {cleanSummary}
                        </p>
                    </div>

                    <div className="pt-6 border-t border-border/40 flex flex-wrap items-center justify-between gap-4">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onReadArticle(article);
                            }}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow cursor-pointer"
                        >
                            <span>{t('actualitesPage.readFullArticle')}</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>

                        <Link
                            to="/catalog"
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs font-mono uppercase tracking-wider text-text-caption hover:text-primary transition-colors inline-flex items-center gap-1"
                        >
                            {t('actualitesPage.exploreCatalog')}
                            <ArrowRight className="w-3 h-3" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};
