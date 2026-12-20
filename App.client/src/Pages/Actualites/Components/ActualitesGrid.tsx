import React from 'react';
import { Calendar, ArrowRight, ShieldCheck, Cpu, Layers, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SiteArticle } from '@/features/settings/siteSettings.service';
import { LazyImage } from '@/components/common/LazyImage';
import { PromoBadge } from '@/components/common/PromoBadge';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

interface ActualitesGridProps {
    articles: SiteArticle[];
    onReadArticle: (article: SiteArticle) => void;
}

export const ActualitesGrid: React.FC<ActualitesGridProps> = ({
    articles,
    onReadArticle
}) => {
    const { t } = useTranslation();
    const { campaignInfo } = useSiteSettings();

    const getCategoryBadge = (category: string) => {
        const cat = category.toLowerCase();
        if (cat.includes('security') || cat.includes('sécurité')) {
            return { label: t('actualitesPage.badgeSecurity'), icon: ShieldCheck };
        }
        if (cat.includes('engineering') || cat.includes('infrastructure')) {
            return { label: t('actualitesPage.badgeEngineering'), icon: Cpu };
        }
        if (cat.includes('architecture') || cat.includes('product')) {
            return { label: t('actualitesPage.badgeArchitecture'), icon: Layers };
        }
        return { label: t('actualitesPage.badgeOfficial'), icon: Tag };
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {articles.map(article => {
                const badge = getCategoryBadge(article.category);
                const BadgeIcon = badge.icon;
                const cleanSummary = article.summary || '';

                return (
                    <article
                        key={article.id}
                        className="bg-surface-raised border border-border/50 hover:border-primary/60 rounded-2xl overflow-hidden shadow-lg hover:-translate-y-1.5 transition-all duration-300 flex flex-col group cursor-pointer"
                        onClick={() => onReadArticle(article)}
                    >
                        {/* Image Header */}
                        <div className="aspect-[16/10] overflow-hidden bg-muted relative">
                            <LazyImage
                                src={article.imageUrl}
                                alt={article.title}
                                fallbackSrc="/hero-residence-placeholder.webp"
                                containerClassName="w-full h-full"
                                imgClassName="group-hover:scale-105 transition-transform duration-700"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-zinc-950/90 backdrop-blur-md text-primary border border-primary/30">
                                    {article.category}
                                </span>
                                {article.hasDiscountBadge && (
                                    <PromoBadge text={campaignInfo.getEffectiveOfferName(article.discountBadgeText)} size="sm" />
                                )}
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="p-6 md:p-7 flex-1 flex flex-col justify-between space-y-4">
                            <div className="space-y-2.5">
                                <div className="flex items-center gap-2 text-[11px] text-text-caption font-mono">
                                    <Calendar className="w-3.5 h-3.5 text-primary" />
                                    <span>{article.date}</span>
                                </div>
                                <h3 className="font-serif font-bold text-xl text-text-heading group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                                    {article.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-text-body/85 font-light leading-relaxed line-clamp-3">
                                    {cleanSummary}
                                </p>
                            </div>

                            <div className="pt-4 border-t border-border/40 flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onReadArticle(article);
                                    }}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary group-hover:gap-2.5 transition-all cursor-pointer"
                                >
                                    <span>{t('actualitesPage.readArticle')}</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                                <span className="inline-flex items-center gap-1 text-[11px] text-text-caption font-mono font-medium">
                                    <BadgeIcon className="w-3 h-3 text-primary" />
                                    <span>{badge.label}</span>
                                </span>
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
};
