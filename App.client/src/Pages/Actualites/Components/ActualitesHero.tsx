import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ActualitesHeroProps {
    categories: string[];
    selectedCategory: string;
    onSelectCategory: (cat: string) => void;
    totalArticlesCount: number;
}

export const ActualitesHero: React.FC<ActualitesHeroProps> = ({
    categories,
    selectedCategory,
    onSelectCategory,
    totalArticlesCount
}) => {
    const { t } = useTranslation();

    return (
        <section className="relative pt-28 pb-14 md:pt-36 md:pb-16 bg-zinc-950 text-white overflow-hidden border-b border-white/10">
            <img
                src="/hero-residence-placeholder.webp"
                alt={t('actualitesPage.heroAlt')}
                width={1080}
                height={675}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-35 transition-transform duration-1000 scale-[1.01]"
            />

            <div className="absolute inset-0 bg-black/45 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/95 via-zinc-950/55 to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/45 to-transparent pointer-events-none" />

            <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 relative z-10 flex flex-col">
                <nav
                    aria-label={t('actualitesPage.breadcrumbAria')}
                    className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/75 font-medium mb-5"
                >
                    <Link to="/" className="hover:text-primary transition-colors">
                        {t('nav.home')}
                    </Link>
                    <span className="text-white/30" aria-hidden>&gt;</span>
                    <span className="text-primary font-semibold">
                        {t('nav.news')}
                    </span>
                </nav>

                <div className="max-w-4xl space-y-4">
                    <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.08] text-white tracking-tight">
                        {t('actualitesPage.heroTitle')}
                    </h1>

                    <p className="text-white/85 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-2xl">
                        {t('actualitesPage.heroSubtitle')}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/70 font-mono tracking-wider uppercase">
                        <span className="flex items-center gap-1.5 text-primary">
                            <Layers className="w-3.5 h-3.5" />
                            {t('actualitesPage.publicationsCount', { count: totalArticlesCount })}
                        </span>
                        <span className="text-white/20">•</span>
                        <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-primary" />
                            {t('actualitesPage.continuousDelivery')}
                        </span>
                    </div>
                </div>

                {/* Filter Category Pills */}
                <div className="flex flex-wrap items-center gap-2.5 mt-8 pt-6 border-t border-white/10">
                    {categories.map((cat) => {
                        const active = selectedCategory === cat;
                        return (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => onSelectCategory(cat)}
                                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                                    active
                                        ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25 font-bold'
                                        : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white border border-white/15'
                                }`}
                            >
                                {cat === '__all__' ? t('actualitesPage.allCategories') : cat}
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
