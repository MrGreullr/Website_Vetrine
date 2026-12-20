import { useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLanguageStore } from '@/stores/language.store';
import { useTheme } from '@/features/theme/ThemeProvider';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

/**
 * Represents the SEO metadata for a single page.
 */
export interface SeoMeta {
    title: string;
    description: string;
    siteName?: string;
    canonical?: string;
    keywords?: string[];
    ogType?: 'website' | 'article' | 'profile';
    ogImage?: string;
    ogImageAlt?: string;
    twitterCard?: 'summary' | 'summary_large_image';
    noindex?: boolean;
    nofollow?: boolean;
    googleVerification?: string;
    structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

interface SeoHelmetProps {
    meta: SeoMeta;
    baseUrl?: string;
}

const DEFAULT_BASE_URL =
    import.meta.env.VITE_APP_URL ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://example.com');
const DEFAULT_OG_IMAGE = '/logo.svg';
const DEFAULT_TWITTER_CARD: SeoMeta['twitterCard'] = 'summary_large_image';

/**
 * SeoHelmet — Centralized Agnostic SEO & Social Head Tag Manager.
 */
export default function SeoHelmet({ meta, baseUrl = DEFAULT_BASE_URL }: SeoHelmetProps) {
    const language = useLanguageStore((s) => s.language);
    const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);
    const { resolvedMode } = useTheme();
    const { companyInfo } = useSiteSettings();

    // Strip initial SSR-injected tags once React takes ownership via react-helmet-async
    useLayoutEffect(() => {
        document.head.querySelectorAll('[data-ssr-seo="true"]').forEach((el) => el.remove());
    }, []);
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const canonical = meta.canonical ? `${cleanBase}${meta.canonical}` : undefined;
    const defaultLogo = companyInfo.resolveLogoUrl(language, resolvedMode) || DEFAULT_OG_IMAGE;
    const ogImage = meta.ogImage
        ? (meta.ogImage.startsWith('http') ? meta.ogImage : `${cleanBase}${meta.ogImage.startsWith('/') ? '' : '/'}${meta.ogImage}`)
        : `${cleanBase}${defaultLogo.startsWith('/') ? '' : '/'}${defaultLogo}`;
    const robots = [meta.noindex ? 'noindex' : 'index', meta.nofollow ? 'nofollow' : 'follow'].join(',');

    const structuredDataList = meta.structuredData
        ? (Array.isArray(meta.structuredData) ? meta.structuredData : [meta.structuredData])
        : [];

    return (
        <Helmet>
            {/* Primary Meta */}
            <title>{meta.title}</title>
            <meta name="description" content={meta.description} />
            {meta.keywords && meta.keywords.length > 0 && (
                <meta name="keywords" content={meta.keywords.join(', ')} />
            )}
            <meta name="robots" content={robots} />
            {meta.googleVerification && (
                <meta name="google-site-verification" content={meta.googleVerification} />
            )}

            {/* Canonical & Active-Language Hreflang Alternates */}
            {canonical && <link rel="canonical" href={canonical} />}
            {canonical && enabledLanguages.map((lang) => (
                <link key={lang} rel="alternate" hrefLang={lang} href={`${canonical}${canonical.includes('?') ? '&' : '?'}lang=${lang}`} />
            ))}
            {canonical && <link rel="alternate" hrefLang="x-default" href={canonical} />}

            {/* Open Graph Metadata */}
            <meta property="og:site_name" content={meta.siteName || 'Enterprise Platform'} />
            <meta property="og:title" content={meta.title} />
            <meta property="og:description" content={meta.description} />
            <meta property="og:type" content={meta.ogType || 'website'} />
            {canonical && <meta property="og:url" content={canonical} />}
            <meta property="og:image" content={ogImage} />
            <meta property="og:image:alt" content={meta.ogImageAlt || meta.title} />

            {/* Twitter Cards */}
            <meta name="twitter:card" content={meta.twitterCard || DEFAULT_TWITTER_CARD} />
            <meta name="twitter:title" content={meta.title} />
            <meta name="twitter:description" content={meta.description} />
            <meta name="twitter:image" content={ogImage} />
            <meta name="twitter:image:alt" content={meta.ogImageAlt || meta.title} />

            {/* Schema.org JSON-LD Structured Data */}
            {structuredDataList.map((dataObj, idx) => (
                <script key={idx} type="application/ld+json">
                    {JSON.stringify(dataObj)}
                </script>
            ))}
        </Helmet>
    );
}
