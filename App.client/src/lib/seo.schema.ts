import { formatProjectTitle, formatProjectLocation } from '@/utils/projectFormatter';

export const DEFAULT_BRAND_NAME = 'Enterprise Platform';
export const DEFAULT_BRAND_TAGLINE = 'Modular enterprise showcase platform engineered with Clean Architecture and React 19.';

export function resolveProductionUrl(overrideBaseUrl?: string): string {
    if (overrideBaseUrl && /^https?:\/\//i.test(overrideBaseUrl.trim())) {
        return overrideBaseUrl.trim().replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined' && window.location?.origin) {
        return window.location.origin.replace(/\/+$/, '');
    }
    return 'https://example.com';
}

export interface DynamicOrgSeoContext {
    brandName?: string;
    baseUrl?: string;
    phone?: string;
    email?: string;
    address?: string;
    logoUrl?: string;
    currency?: string;
    sameAs?: string[];
    aliases?: string[];
    focusRegions?: string[];
    knowsAbout?: string[];
}

export function realEstateOrganizationStructuredData(ctx?: DynamicOrgSeoContext): Record<string, unknown> {
    const baseUrl = resolveProductionUrl(ctx?.baseUrl);
    const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
    const logoPath = ctx?.logoUrl || '/logo.svg';
    const fullLogoUrl = logoPath.startsWith('http') ? logoPath : `${baseUrl}${logoPath.startsWith('/') ? '' : '/'}${logoPath}`;

    const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: brandName,
        url: baseUrl,
        logo: {
            '@type': 'ImageObject',
            url: fullLogoUrl,
            width: '240',
            height: '60'
        },
        image: fullLogoUrl,
        description: DEFAULT_BRAND_TAGLINE,
        telephone: ctx?.phone || '+1 (555) 000-0000',
        email: ctx?.email || 'contact@example.com',
        currenciesAccepted: ctx?.currency || 'USD',
    };

    if (ctx?.address) {
        schema.address = {
            '@type': 'PostalAddress',
            streetAddress: ctx.address,
        };
    }
    if (ctx?.aliases && ctx.aliases.length > 0) {
        schema.alternateName = ctx.aliases;
    }
    if (ctx?.focusRegions && ctx.focusRegions.length > 0) {
        schema.areaServed = ctx.focusRegions.map(name => ({ '@type': 'AdministrativeArea', name }));
    }
    if (ctx?.knowsAbout && ctx.knowsAbout.length > 0) {
        schema.knowsAbout = ctx.knowsAbout;
    }
    if (ctx?.sameAs && ctx.sameAs.length > 0) {
        schema.sameAs = ctx.sameAs;
    }

    return schema;
}

export function residenceListingStructuredData(
    project: {
        id: string;
        slug?: string;
        name: string;
        location: string;
        shortDescription?: string | null;
        seoDescription?: string | null;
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
    ctx?: DynamicOrgSeoContext
): Record<string, unknown> {
    const baseUrl = resolveProductionUrl(ctx?.baseUrl);
    const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
    const currency = ctx?.currency || 'USD';
    const title = formatProjectTitle(project.name);
    const location = formatProjectLocation(project.location);
    const slugOrId = project.slug || project.id;
    const canonicalUrl = `${baseUrl}/catalog/${slugOrId}`;

    const unitsStructured = (project.units || [])
        .filter(u => u.status !== 'Sold' && u.status !== 'Unavailable' && u.status !== 'Vendu')
        .map(u => {
            const offer: Record<string, unknown> = {
                '@type': 'Offer',
                priceCurrency: currency,
                price: u.price || undefined,
                availability: u.status === 'Reserved' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
                seller: {
                    '@type': 'Organization',
                    name: brandName,
                    url: baseUrl,
                },
            };

            if (u.hasDiscount && u.originalPrice && u.price && u.originalPrice > u.price) {
                offer.priceSpecification = {
                    '@type': 'UnitPriceSpecification',
                    priceType: 'https://schema.org/StrikethroughPrice',
                    price: u.originalPrice,
                    priceCurrency: currency,
                };
            }

            return {
                '@type': 'Product',
                name: u.title || `${u.typology} — ${title}`,
                description: `${u.typology || 'Variant'} of ${title} (${location}).`,
                offers: offer,
            };
        });

    const pricedUnits = (project.units || []).filter(u => u.price && u.price > 0 && u.status !== 'Sold' && u.status !== 'Unavailable');
    const result: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': canonicalUrl,
        name: title,
        description: project.seoDescription || project.shortDescription || DEFAULT_BRAND_TAGLINE,
        image: project.heroImageUrl
            ? (project.heroImageUrl.startsWith('http') ? project.heroImageUrl : `${baseUrl}${project.heroImageUrl}`)
            : `${baseUrl}/logo.svg`,
        category: location || 'Enterprise Solutions',
        brand: {
            '@type': 'Brand',
            name: brandName,
        },
        hasVariant: unitsStructured.length > 0 ? unitsStructured : undefined,
    };

    if (pricedUnits.length > 0) {
        const prices = pricedUnits.map(u => u.price as number);
        result.offers = {
            '@type': 'AggregateOffer',
            priceCurrency: currency,
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: pricedUnits.length,
            url: canonicalUrl,
        };
    }

    return result;
}

export function websiteSearchStructuredData(ctx?: DynamicOrgSeoContext): Record<string, unknown> {
    const baseUrl = resolveProductionUrl(ctx?.baseUrl);
    const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;

    return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        name: brandName,
        url: baseUrl,
        inLanguage: ['fr', 'en', 'ar'],
        publisher: {
            '@id': `${baseUrl}/#organization`,
        },
        potentialAction: {
            '@type': 'SearchAction',
            target: {
                '@type': 'EntryPoint',
                urlTemplate: `${baseUrl}/catalog?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
        },
    };
}

export function breadcrumbStructuredData(
    items: { name: string; path: string }[],
    baseUrlOverride?: string
): Record<string, unknown> {
    const baseUrl = resolveProductionUrl(baseUrlOverride);
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: `${baseUrl}${item.path}`,
        })),
    };
}

export function aboutPageStructuredData(ctx?: DynamicOrgSeoContext): Record<string, unknown> {
    const baseUrl = resolveProductionUrl(ctx?.baseUrl);
    const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;

    return {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        '@id': `${baseUrl}/about#webpage`,
        name: `About Us | ${brandName}`,
        url: `${baseUrl}/about`,
        description: DEFAULT_BRAND_TAGLINE,
        mainEntity: {
            '@type': 'Organization',
            name: brandName,
            url: baseUrl,
            knowsAbout: ctx?.knowsAbout && ctx.knowsAbout.length > 0
                ? ctx.knowsAbout
                : ['Clean Architecture', 'Modular Catalog Systems', 'Enterprise Security', 'React 19'],
        },
    };
}

export function newsArticleStructuredData(
    article: {
        id: string;
        slug?: string;
        title: string;
        date: string;
        summary?: string;
        content?: string;
        imageUrl?: string;
        category?: string;
    },
    ctx?: DynamicOrgSeoContext
): Record<string, unknown> {
    const baseUrl = resolveProductionUrl(ctx?.baseUrl);
    const brandName = ctx?.brandName || DEFAULT_BRAND_NAME;
    const slugOrId = article.slug || article.id;

    return {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${baseUrl}/actualites/${slugOrId}`,
        headline: article.title,
        description: article.summary || article.title,
        articleBody: article.content || '',
        image: article.imageUrl
            ? (article.imageUrl.startsWith('http') ? article.imageUrl : `${baseUrl}${article.imageUrl.startsWith('/') ? '' : '/'}${article.imageUrl}`)
            : `${baseUrl}/logo.svg`,
        datePublished: article.date,
        publisher: {
            '@type': 'Organization',
            name: brandName,
            logo: {
                '@type': 'ImageObject',
                url: `${baseUrl}/logo.svg`,
            },
        },
    };
}

export function homeFaqStructuredData(): Record<string, unknown> {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
            {
                '@type': 'Question',
                name: 'What architectural patterns does this platform implement?',
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'The platform is built on Clean Architecture (Domain, Application, Infrastructure, Server) paired with React 19, TypeScript, and Tailwind CSS.',
                },
            },
            {
                '@type': 'Question',
                name: 'How is data security and authorization handled?',
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'It features fine-grained permission-based authorization, JWT authentication with token rotation, and a transactional outbox audit trail.',
                },
            },
        ],
    };
}

export function residencesFaqStructuredData(): Record<string, unknown> {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
            {
                '@type': 'Question',
                name: 'Can catalog items and variants be customized for different industries?',
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes, the catalog, attributes, pricing, and theme schema are domain-agnostic and adapt to any product or service catalog.',
                },
            },
        ],
    };
}

export function contactFaqStructuredData(): Record<string, unknown> {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
            {
                '@type': 'Question',
                name: 'How are visitor inquiries processed?',
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Inquiries are submitted over rate-limited public endpoints, persisted securely, and managed by administrators with audit logging.',
                },
            },
        ],
    };
}
