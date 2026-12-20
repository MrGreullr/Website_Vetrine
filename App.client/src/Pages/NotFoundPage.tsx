import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, Building2, Mail } from 'lucide-react';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export const NotFoundPage: React.FC = () => {
    const { t } = useTranslation();

    return (
        <main className="min-h-[75vh] flex items-center justify-center px-4 py-16 relative overflow-hidden bg-background">
            <SeoHelmet meta={seoConfig.notFound()} />

            {/* Subtle architectural background grid */}
            <div
                className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
                style={{
                    backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                    backgroundSize: '32px 32px'
                }}
            />

            <div className="relative z-10 max-w-xl w-full text-center space-y-8 animate-fade-in">
                {/* Visual architectural monogram / 404 badge */}
                <div className="inline-flex items-center justify-center">
                    <div className="relative">
                        <span className="font-heading text-8xl md:text-9xl font-extrabold tracking-tighter text-primary/10 select-none">
                            {t('notFoundPage.code')}
                        </span>
                    </div>
                </div>

                <div className="space-y-3">
                    <h1 className="font-heading text-2xl md:text-3xl font-semibold text-text-heading">
                        {t('notFoundPage.title')}
                    </h1>
                    <p className="text-sm md:text-base text-text-caption max-w-md mx-auto leading-relaxed">
                        {t('notFoundPage.subtitle')}
                    </p>
                </div>

                {/* Tactical navigation links */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <Link
                        to="/"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover shadow-sm transition-all hover:shadow"
                    >
                        <Home className="w-4 h-4" />
                        {t('notFoundPage.homeBtn')}
                    </Link>

                    <Link
                        to="/catalog"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-border-subtle bg-card hover:bg-muted text-text-heading font-medium text-sm transition-all"
                    >
                        <Building2 className="w-4 h-4 text-secondary" />
                        {t('notFoundPage.catalogBtn')}
                    </Link>

                    <Link
                        to="/contact"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-text-caption hover:text-text-heading text-sm transition-colors"
                    >
                        <Mail className="w-4 h-4" />
                        {t('common.contact', 'Contact')}
                    </Link>
                </div>
            </div>
        </main>
    );
};

export default NotFoundPage;
