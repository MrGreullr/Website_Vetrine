import React from 'react';
import { X, Calendar, Phone, ArrowRight, Layers, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { SiteArticle } from '@/features/settings/siteSettings.service';
import { PromoBadge } from '@/components/common/PromoBadge';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

interface ActualitesArticleModalProps {
    article: SiteArticle | null;
    onClose: () => void;
}

export const ActualitesArticleModal: React.FC<ActualitesArticleModalProps> = ({
    article,
    onClose
}) => {
    const { t } = useTranslation();
    const { campaignInfo } = useSiteSettings();
    if (!article) return null;

    const cleanSummary = article.summary || '';
    const cleanContent = article.content || '';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-surface-raised border border-border/50 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative"
                onClick={e => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-5 right-5 z-20 p-2.5 rounded-full bg-black/50 hover:bg-black/80 text-white/90 hover:text-white border border-white/20 backdrop-blur-md transition-all cursor-pointer shadow-lg"
                    aria-label={t('actualitesPage.closeArticleAria')}
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="aspect-[16/9] w-full overflow-hidden bg-muted relative">
                    <img
                        src={article.imageUrl || '/hero-residence-placeholder.webp'}
                        alt={article.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-black/25 to-transparent pointer-events-none" />

                    <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-primary text-primary-foreground shadow-md">
                                {article.category}
                            </span>
                            {article.hasDiscountBadge && (
                                <PromoBadge text={campaignInfo.getEffectiveOfferName(article.discountBadgeText)} size="sm" />
                            )}
                            <span className="text-xs font-mono text-white/90 bg-black/50 px-3 py-1.5 rounded-lg backdrop-blur-md border border-white/15 flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-primary" />
                                {article.date}
                            </span>
                        </div>

                        <span className="text-xs font-mono text-white/80 hidden sm:flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                            {t('actualitesPage.verifiedPublication')}
                        </span>
                    </div>
                </div>

                <div className="p-6 sm:p-8 lg:p-10 space-y-7">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                            <Layers className="w-3.5 h-3.5" />
                            <span>{t('actualitesPage.modalEyebrow')}</span>
                        </div>

                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-text-heading tracking-tight leading-snug">
                            {article.title}
                        </h2>

                        {cleanSummary && (
                            <p className="text-sm sm:text-base font-serif italic text-text-heading/90 leading-relaxed border-l-3 border-primary pl-4 py-1 bg-surface-floating rounded-r-xl">
                                {cleanSummary}
                            </p>
                        )}
                    </div>

                    <div className="text-sm sm:text-base text-text-body font-light leading-relaxed space-y-4 whitespace-pre-line border-t border-border/30 pt-6">
                        {cleanContent}
                    </div>

                    <div className="pt-6 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <Link
                            to="/catalog"
                            onClick={onClose}
                            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-text-caption hover:text-primary transition-colors"
                        >
                            <span>{t('actualitesPage.exploreSolutionsCatalog')}</span>
                            <ArrowRight className="w-4 h-4 text-primary" />
                        </Link>

                        <Link
                            to="/contact"
                            onClick={onClose}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow"
                        >
                            <Phone className="w-4 h-4" />
                            <span>{t('actualitesPage.contactTeam')}</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};
