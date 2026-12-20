import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { getArticleSlug, type SiteArticle } from '@/features/settings/siteSettings.service';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

import { ActualitesHero } from './Components/ActualitesHero';
import { ActualitesFeaturedCard } from './Components/ActualitesFeaturedCard';
import { ActualitesGrid } from './Components/ActualitesGrid';
import { ActualitesArticleModal } from './Components/ActualitesArticleModal';

export const ALL_CATEGORIES = '__all__';

export default function ActualitesPage() {
    const { slug } = useParams<{ slug?: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { newsArticles, companyInfo, seoInfo } = useSiteSettings();
    const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);

    const activeArticle = useMemo(() => {
        if (!slug) return null;
        return newsArticles.find(a => getArticleSlug(a) === slug || a.id === slug) || null;
    }, [slug, newsArticles]);

    const handleOpenArticle = (article: SiteArticle) => {
        navigate(`/actualites/${getArticleSlug(article)}`);
    };

    const handleCloseArticle = () => {
        navigate('/actualites');
    };

    const categories = useMemo(() => {
        const dynamic = Array.from(new Set(newsArticles.map(a => a.category).filter(Boolean)));
        return [ALL_CATEGORIES, ...dynamic];
    }, [newsArticles]);

    const filteredArticles = selectedCategory === ALL_CATEGORIES
        ? newsArticles
        : newsArticles.filter(a => a.category.toLowerCase() === selectedCategory.toLowerCase());

    const featuredArticle = filteredArticles.length > 0 ? filteredArticles[0] : null;
    const secondaryArticles = filteredArticles.length > 1 ? filteredArticles.slice(1) : [];

    return (
        <div className="min-h-screen bg-background text-text-body font-sans selection:bg-primary/30 selection:text-primary-foreground pb-24">
            <SeoHelmet
                meta={seoConfig.actualites(
                    newsArticles,
                    activeArticle,
                    activeArticle ? getArticleSlug(activeArticle) : undefined,
                    {
                        brandName: companyInfo.name,
                        baseUrl: seoInfo.baseUrl,
                        logoUrl: '/logo.svg',
                        customTitle: seoInfo.routes.actualitesTitle,
                        customDescription: seoInfo.routes.actualitesDesc,
                        globalKeywords: seoInfo.globalKeywords,
                        googleVerification: seoInfo.googleVerification,
                    }
                )}
            />

            <ActualitesHero
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                totalArticlesCount={newsArticles.length}
            />

            <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 pt-16">
                {featuredArticle && (
                    <ActualitesFeaturedCard
                        article={featuredArticle}
                        onReadArticle={handleOpenArticle}
                    />
                )}

                {secondaryArticles.length > 0 && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between border-b border-border/40 pb-4">
                            <h2 className="text-xl sm:text-2xl font-serif font-bold text-text-heading">
                                {t('actualitesPage.moreArticlesTitle')}
                            </h2>
                            <span className="text-xs font-mono uppercase tracking-widest text-text-caption">
                                {t('actualitesPage.publicationsShort', { count: secondaryArticles.length })}
                            </span>
                        </div>

                        <ActualitesGrid
                            articles={secondaryArticles}
                            onReadArticle={handleOpenArticle}
                        />
                    </div>
                )}

                {filteredArticles.length === 0 && (
                    <div className="py-20 text-center space-y-4 bg-surface-raised border border-border/40 rounded-3xl max-w-md mx-auto p-8 shadow-sm">
                        <p className="text-text-caption text-sm font-light">
                            {t('actualitesPage.emptyCategory')}
                        </p>
                        <button
                            type="button"
                            onClick={() => setSelectedCategory(ALL_CATEGORIES)}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider rounded-xl hover:brightness-110 transition-all shadow-glow cursor-pointer"
                        >
                            {t('actualitesPage.viewAllNews')}
                        </button>
                    </div>
                )}
            </div>

            <ActualitesArticleModal
                article={activeArticle}
                onClose={handleCloseArticle}
            />
        </div>
    );
}
