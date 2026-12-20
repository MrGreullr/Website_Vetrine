import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Tag, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

interface SeoTopicChipsProps {
    tags?: string[];
    title?: string;
    showGoogleReviewCta?: boolean;
    className?: string;
}

/**
 * SeoTopicChips — Subtle editorial topic discovery & regional coverage chips.
 * Links users and search crawlers to filtered catalog collections.
 */
export const SeoTopicChips: React.FC<SeoTopicChipsProps> = ({
    tags,
    title,
    showGoogleReviewCta = false,
    className = '',
}) => {
    const { t } = useTranslation();
    const { seoInfo } = useSiteSettings();
    const resolvedTitle = title || t('catalogPage.popularTopics', 'Related Topics & Deployment Zones');
    const effectiveTags = Array.from(
        new Set([...(tags && tags.length > 0 ? tags : seoInfo.globalKeywords), ...seoInfo.focusRegions])
    ).slice(0, 12);

    if (effectiveTags.length === 0 && !seoInfo.googleReviewUrl) return null;

    return (
        <section
            aria-label={t('catalogPage.popularTopicsAria', 'Related topics and deployment zones')}
            className={`w-full border-t border-border/30 bg-surface/60 py-6 px-6 sm:px-8 md:px-12 lg:px-16 ${className}`}
        >
            <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-text-caption">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span>{resolvedTitle}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {effectiveTags.map((tag) => (
                            <Link
                                key={tag}
                                to={`/catalog?q=${encodeURIComponent(tag)}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-surface-raised border border-border/50 text-text-body hover:border-primary/60 hover:text-text-heading transition-colors"
                            >
                                <Tag className="w-3 h-3 text-primary/80 shrink-0" aria-hidden="true" />
                                <span>{tag}</span>
                            </Link>
                        ))}
                    </div>
                </div>

                {showGoogleReviewCta && seoInfo.googleReviewUrl && (
                    <a
                        href={seoInfo.googleReviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-raised border border-primary/40 text-xs font-semibold text-text-heading hover:border-primary transition-colors shrink-0 self-start md:self-center"
                    >
                        <Star className="w-3.5 h-3.5 text-primary fill-primary" aria-hidden="true" />
                        <span>Consulter ou laisser un avis</span>
                    </a>
                )}
            </div>
        </section>
    );
};

export default SeoTopicChips;
