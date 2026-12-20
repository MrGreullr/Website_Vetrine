import type { SeoMeta } from '@/components/seo/SeoHelmet';
import i18n from '@/lib/i18next';
import { formatProjectTitle, formatProjectLocation } from '@/utils/projectFormatter';
import {
    DEFAULT_BRAND_NAME,
    type DynamicOrgSeoContext,
    realEstateOrganizationStructuredData,
    residenceListingStructuredData,
    websiteSearchStructuredData,
    breadcrumbStructuredData,
    homeFaqStructuredData,
    residencesFaqStructuredData,
    contactFaqStructuredData,
    aboutPageStructuredData,
    newsArticleStructuredData
} from './seo.schema';

export {
    DEFAULT_BRAND_NAME,
    realEstateOrganizationStructuredData,
    residenceListingStructuredData,
    websiteSearchStructuredData,
    breadcrumbStructuredData,
    homeFaqStructuredData,
    residencesFaqStructuredData,
    contactFaqStructuredData,
    aboutPageStructuredData,
    newsArticleStructuredData
};

export interface DynamicSeoOverrides extends DynamicOrgSeoContext {
    customTitle?: string;
    customDescription?: string;
    globalKeywords?: string[];
    googleVerification?: string;
}

const BASE_KEYWORDS = [
    'enterprise platform',
    'modular showcase',
    'clean architecture',
    'react 19',
    'dotnet',
    'scalable solutions'
];

export const seoConfig = {
    home: (ctx?: DynamicSeoOverrides): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        return {
            title: ctx?.customTitle || `${brandName} — ${i18n.t('seo.titles.home', 'Enterprise Showcase & Platform')}`,
            description: ctx?.customDescription || `${brandName} — Modular enterprise showcase built with Clean Architecture, dynamic theming, and React 19.`,
            canonical: '/',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'home', 'platform', 'showcase'])),
            ogType: 'website',
            ogImage: ctx?.logoUrl || '/logo.svg',
            ogImageAlt: brandName,
            structuredData: [
                realEstateOrganizationStructuredData(ctx),
                websiteSearchStructuredData(ctx),
                homeFaqStructuredData()
            ],
        };
    },

    residences: (ctx?: DynamicSeoOverrides): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        return {
            title: ctx?.customTitle || `${i18n.t('seo.titles.catalog', 'Catalog & Solutions')} | ${brandName}`,
            description: ctx?.customDescription || `Explore solutions, offerings, and configurable items built by ${brandName}.`,
            canonical: '/catalog',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'catalog', 'solutions', 'items'])),
            ogType: 'website',
            ogImage: ctx?.logoUrl || '/logo.svg',
            ogImageAlt: `Catalog | ${brandName}`,
            structuredData: [
                breadcrumbStructuredData([
                    { name: 'Home', path: '/' },
                    { name: 'Catalog', path: '/catalog' }
                ], ctx?.baseUrl),
                residencesFaqStructuredData()
            ],
        };
    },

    buildingDetails: (
        project: {
            id: string;
            slug?: string;
            name: string;
            location: string;
            shortDescription?: string | null;
            seoDescription?: string | null;
            seoKeywords?: string[];
            heroImageUrl?: string | null;
            hasDiscount?: boolean;
            discountText?: string | null;
            units?: Array<{
                id?: string;
                title?: string;
                typology?: string;
                price?: number | null;
                originalPrice?: number | null;
                hasDiscount?: boolean;
                discountText?: string | null;
                status?: string;
            }>;
        },
        ctx?: DynamicSeoOverrides
    ): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        const title = formatProjectTitle(project.name);
        const location = formatProjectLocation(project.location);
        const canonicalSlug = project.slug || project.id;
        const description = project.seoDescription || project.shortDescription || `${title} (${location}) — ${brandName}.`;
        const promoKeywords = project.hasDiscount ? [project.discountText || 'special offer', 'promotion'] : [];

        return {
            title: `${title} — ${location} | ${brandName}`,
            description,
            canonical: `/catalog/${canonicalSlug}`,
            keywords: Array.from(new Set([
                ...(ctx?.globalKeywords || BASE_KEYWORDS),
                ...(project.seoKeywords || []),
                project.name,
                title,
                location,
                ...promoKeywords
            ])),
            ogType: 'website',
            ogImage: project.heroImageUrl || ctx?.logoUrl || '/logo.svg',
            ogImageAlt: `${title} - ${location}`,
            structuredData: [
                residenceListingStructuredData(project, ctx),
                breadcrumbStructuredData([
                    { name: 'Home', path: '/' },
                    { name: 'Catalog', path: '/catalog' },
                    { name: title, path: `/catalog/${canonicalSlug}` }
                ], ctx?.baseUrl)
            ],
        };
    },

    about: (ctx?: DynamicSeoOverrides): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        return {
            title: ctx?.customTitle || `${i18n.t('seo.titles.about', 'About Us')} | ${brandName}`,
            description: ctx?.customDescription || `Learn about ${brandName}, our architectural principles, capabilities, and enterprise standards.`,
            canonical: '/about',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'about', 'engineering', 'architecture'])),
            ogType: 'website',
            ogImage: ctx?.logoUrl || '/logo.svg',
            ogImageAlt: `About ${brandName}`,
            structuredData: [
                aboutPageStructuredData(ctx),
                breadcrumbStructuredData([
                    { name: 'Home', path: '/' },
                    { name: 'About', path: '/about' }
                ], ctx?.baseUrl)
            ],
        };
    },

    contact: (ctx?: DynamicSeoOverrides): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        return {
            title: ctx?.customTitle || `${i18n.t('seo.titles.contact', 'Contact Us')} | ${brandName}`,
            description: ctx?.customDescription || `Get in touch with ${brandName} for demonstrations, inquiries, or enterprise support.`,
            canonical: '/contact',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'contact', 'support', 'inquiry'])),
            ogType: 'website',
            ogImage: ctx?.logoUrl || '/logo.svg',
            ogImageAlt: `Contact ${brandName}`,
            structuredData: [
                breadcrumbStructuredData([
                    { name: 'Home', path: '/' },
                    { name: 'Contact', path: '/contact' }
                ], ctx?.baseUrl),
                contactFaqStructuredData()
            ],
        };
    },

    actualites: (
        articles?: Array<{ id: string; slug?: string; title: string; summary?: string; content?: string; date: string; imageUrl?: string; category?: string }>,
        activeArticle?: { id: string; title: string; summary?: string; content?: string; date: string; imageUrl?: string; category?: string } | null,
        activeSlug?: string,
        ctx?: DynamicSeoOverrides
    ): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;

        if (activeArticle && activeSlug) {
            return {
                title: `${activeArticle.title} | ${brandName}`,
                description: activeArticle.summary || activeArticle.title,
                canonical: `/actualites/${activeSlug}`,
                keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), activeArticle.category || 'news', activeArticle.title])),
                ogType: 'article',
                ogImage: activeArticle.imageUrl || ctx?.logoUrl || '/logo.svg',
                ogImageAlt: activeArticle.title,
                structuredData: [
                    breadcrumbStructuredData([
                        { name: 'Home', path: '/' },
                        { name: 'Updates', path: '/actualites' },
                        { name: activeArticle.title, path: `/actualites/${activeSlug}` }
                    ], ctx?.baseUrl),
                    newsArticleStructuredData({ ...activeArticle, slug: activeSlug }, ctx)
                ],
            };
        }

        return {
            title: ctx?.customTitle || `${i18n.t('seo.titles.updates', 'Updates & Releases')} | ${brandName}`,
            description: ctx?.customDescription || `Latest news, updates, and official announcements from ${brandName}.`,
            canonical: '/actualites',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'news', 'releases', 'updates'])),
            ogType: 'website',
            ogImage: ctx?.logoUrl || '/logo.svg',
            ogImageAlt: `Updates & Releases | ${brandName}`,
            structuredData: [
                breadcrumbStructuredData([
                    { name: 'Home', path: '/' },
                    { name: 'Updates', path: '/actualites' }
                ], ctx?.baseUrl),
                ...(articles && articles.length > 0 ? articles.map(a => newsArticleStructuredData(a, ctx)) : [])
            ],
        };
    },

    legalNotice: (ctx?: DynamicSeoOverrides): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        return {
            title: `${i18n.t('seo.titles.legalNotice', 'Legal Notice')} | ${brandName}`,
            description: `Informations légales officielles et mentions réglementaires de ${brandName}.`,
            canonical: '/mentions-legales',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'mentions légales', 'legal notice'])),
            ogType: 'website',
        };
    },

    privacyPolicy: (ctx?: DynamicSeoOverrides): SeoMeta => {
        const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
        return {
            title: `${i18n.t('seo.titles.privacyPolicy', 'Privacy Policy')} | ${brandName}`,
            description: `Politique de protection des données personnelles et engagements de confidentialité de ${brandName}.`,
            canonical: '/politique-de-confidentialite',
            keywords: Array.from(new Set([...(ctx?.globalKeywords || BASE_KEYWORDS), 'privacy policy', 'confidentialité'])),
            ogType: 'website',
        };
    },

    login: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.login', 'Login')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Secure access to administrative portal.',
        canonical: '/login',
        noindex: true,
        nofollow: true,
    }),

    register: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.register', 'Register')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Create an account to access the platform.',
        canonical: '/register',
        noindex: true,
        nofollow: true,
    }),

    profile: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.profile', 'Profile')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Manage account settings and security preferences.',
        noindex: true,
    }),

    userManagement: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.userManagement', 'User Management')} | ${DEFAULT_BRAND_NAME}`,
        description: 'System administration and role permissions.',
        noindex: true,
    }),

    auditLogs: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.auditLogs', 'Audit Logs')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Historical security events and administrative audit records.',
        noindex: true,
    }),

    settings: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.settings', 'System Settings')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Dynamic platform configuration and content management.',
        noindex: true,
    }),

    forgotPassword: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.forgotPassword', 'Forgot Password')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Password recovery.',
        noindex: true,
        nofollow: true,
    }),

    resetPassword: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.resetPassword', 'Reset Password')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Set a new account password.',
        noindex: true,
        nofollow: true,
    }),

    notifications: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.notifications', 'Notifications')} | ${DEFAULT_BRAND_NAME}`,
        description: 'Live alerts and communications.',
        canonical: '/notifications',
        noindex: true,
    }),

    notFound: (): SeoMeta => ({
        title: `${i18n.t('seo.titles.notFound', 'Page Not Found (404)')} | ${DEFAULT_BRAND_NAME}`,
        description: 'The requested page was not found.',
        noindex: true,
    }),
};
