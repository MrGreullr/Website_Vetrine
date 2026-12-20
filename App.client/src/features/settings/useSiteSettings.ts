import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
    siteSettingsService, 
    type SiteArticle, 
    type AboutQuote,
    type AboutPillar,
    type AboutProgramSpec,
    DEFAULT_ABOUT_PILLARS,
    DEFAULT_ABOUT_PROGRAM_SPECS
} from './siteSettings.service';
import { company, aboutValues, stats } from '@/constants/content';
import { useLanguageStore, type SupportedLang } from '@/stores/language.store';
import {
    getResolvedSettingValue,
    parseEnabledLanguagesList,
    parseLogoVariants,
    resolveItemTranslation,
    resolveLogoVariantUrl,
} from './settingsLocalization';

const DEFAULT_ARTICLES: SiteArticle[] = [
    {
        id: 'news-1',
        title: 'Modular Architecture & Dynamic Token Hydration',
        category: 'Architecture',
        date: 'November 2026',
        summary: 'Platform runtime configurations now hydrate public endpoints automatically, allowing instantaneous theme and palette switches.',
        content: 'Theme variables dynamically update CSS custom properties on document root without recompilation.',
        imageUrl: '/hero-residence-placeholder.webp'
    },
    {
        id: 'news-2',
        title: 'Granular RBAC and Security Subsystem Active',
        category: 'Security',
        date: 'October 2026',
        summary: 'Role-based access control and JWT token refresh policies are now active across all API gateways.',
        content: 'Permission-based policies allow declarative endpoint protection and tenant isolation across all enterprise modules.',
        imageUrl: '/Living_dining room.webp'
    },
    {
        id: 'news-3',
        title: 'Multi-Storage Media Pipelines and Outbox Auditing',
        category: 'Infrastructure',
        date: 'September 2026',
        summary: 'High-performance background workers now process asynchronous media conversion and transactional audit logging.',
        content: 'Integrations for local disk, S3/MinIO object stores, and resilient background queues ensure robust operational guarantees.',
        imageUrl: '/Bedroom_workspace_nook_02.webp'
    }
];

export type { LocationItem } from './siteSettings.service';
import type { LocationItem } from './siteSettings.service';

const DEFAULT_LOCATIONS: LocationItem[] = [
    {
        city: 'Global Zone Alpha',
        description: 'Primary deployment region hosting core microservices, transactional databases, and resilient outbox dispatchers.',
        highlight: 'Primary Cloud Hub'
    },
    {
        city: 'Global Zone Beta',
        description: 'Secondary edge region delivering high-availability read replicas, distributed media pipelines, and CDN endpoints.',
        highlight: 'High Availability Replica'
    }
];

let cachedSettings: Record<string, string> | null = null;
let inFlightSettingsPromise: Promise<Record<string, string>> | null = null;
const settingsSubscribers = new Set<(data: Record<string, string>) => void>();

function syncLanguagePolicyFromSettings(data: Record<string, string>) {
    const enabled = parseEnabledLanguagesList(data['Regional.EnabledLanguages']);
    const defaultLang = data['Regional.Language'] || enabled[0] || 'en';
    useLanguageStore.getState().setLanguagePolicy(enabled, defaultLang);
}

export function invalidatePublicSettingsCache(): void {
    cachedSettings = null;
    inFlightSettingsPromise = null;
    void fetchSharedPublicSettings()
        .then((data) => {
            settingsSubscribers.forEach((cb) => cb(data));
        })
        .catch(() => {
            // Best-effort live background refresh
        });
}

function fetchSharedPublicSettings(): Promise<Record<string, string>> {
    if (cachedSettings) return Promise.resolve(cachedSettings);
    if (!inFlightSettingsPromise) {
        inFlightSettingsPromise = siteSettingsService.getPublicSettings()
            .then(data => {
                cachedSettings = data;
                inFlightSettingsPromise = null;
                syncLanguagePolicyFromSettings(data);
                return data;
            })
            .catch(err => {
                inFlightSettingsPromise = null;
                throw err;
            });
    }
    return inFlightSettingsPromise;
}

export function useSiteSettings() {
    const [settings, setSettings] = useState<Record<string, string>>(cachedSettings || {});
    const [isLoading, setIsLoading] = useState<boolean>(!cachedSettings);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await siteSettingsService.getPublicSettings();
            cachedSettings = data;
            syncLanguagePolicyFromSettings(data);
            setSettings(data);
            settingsSubscribers.forEach((cb) => cb(data));
            setError(null);
        } catch (err: unknown) {
            console.warn('Failed to reload site settings:', err);
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        const onUpdate = (data: Record<string, string>) => {
            if (isMounted) {
                setSettings(data);
                setIsLoading(false);
            }
        };
        settingsSubscribers.add(onUpdate);

        if (!cachedSettings) {
            fetchSharedPublicSettings()
                .then(data => {
                    if (isMounted) {
                        setSettings(data);
                        setIsLoading(false);
                    }
                })
                .catch(err => {
                    if (isMounted) {
                        console.warn('Failed to load site settings from API, using defaults:', err);
                        setError(err instanceof Error ? err.message : 'Unknown error');
                        setIsLoading(false);
                    }
                });
        }
        return () => {
            isMounted = false;
            settingsSubscribers.delete(onUpdate);
        };
    }, []);

    const language = useLanguageStore((s) => s.language);
    const get = useCallback((key: string, fallback = ''): string => {
        return getResolvedSettingValue(settings, key, language, fallback);
    }, [settings, language]);

    const companyInfo = useMemo(() => {
        const logoUrl = get('Company.LogoUrl', '/logo.svg');
        const logoVariants = parseLogoVariants(settings['Company.LogoVariantsJson']);
        const resolveLogoUrl = (targetLang?: SupportedLang, mode: 'light' | 'dark' = 'dark') =>
            resolveLogoVariantUrl(logoVariants, logoUrl, targetLang || language, mode);

        return {
        name: get('Company.Name', company.name),
        tradeName: get('Company.TradeName', company.name),
        phone: get('Company.Phone', company.phone),
        secondaryPhone: get('Company.SecondaryPhone', company.secondaryPhone),
        phoneHref: `tel:${get('Company.Phone', company.phone).replace(/[^0-9+]/g, '')}`,
        email: get('Company.Email', company.email),
        address: get('Company.Address', company.address),
        showroomAddress: get('Company.ShowroomAddress', company.showroomAddress),
        workingHours: get('Company.WorkingHours', company.workingHours),
        facebook: get('Company.Facebook', 'https://facebook.com/example'),
        instagram: get('Company.Instagram', 'https://instagram.com/example'),
        linkedin: get('Company.LinkedIn', 'https://linkedin.com/company/example'),
        ouedkniss: get('Company.Ouedkniss', company.ouedkniss || 'https://www.ouedkniss.com/store/example'),
        tiktok: get('Company.TikTok', company.tiktok || 'https://tiktok.com/@example'),
        whatsApp: get('Company.WhatsApp', '+15550000000'),
        whatsAppHref: (() => {
            const raw = get('Company.WhatsApp', get('Company.Phone', '+15550000000')).replace(/[^0-9]/g, '');
            return `https://wa.me/${raw}`;
        })(),
        mapsUrl: get('Company.MapsUrl', 'https://maps.google.com'),
        legalForm: get('Company.LegalForm', 'SPA'),
        legalRC: get('Company.RC', 'RC-000000-B00'),
        legalNIF: get('Company.NIF', '000000000000000'),
        legalNIS: get('Company.NIS', '000000000000000'),
        legalRegulator: get('Company.LegalRegulator', 'Standard Corporate Compliance & ISO-Aligned Security Governance'),
        website: get('Company.Website', ''),
        logoUrl,
        logoVariants,
        resolveLogoUrl,
        };
    }, [get, settings, language]);

    const heroInfo = useMemo(() => {
        let heroImages: string[] = [
            '/hero-residence-placeholder.webp',
            '/Living_dining room.webp',
            '/Bedroom_workspace_nook_02.webp',
            '/bedroom.webp',
            '/03.webp',
        ];
        const rawHeroImages = settings['Home.HeroImagesJson'];
        if (rawHeroImages) {
            try {
                const parsed = JSON.parse(rawHeroImages);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    heroImages = parsed;
                }
            } catch {
                console.warn('Failed to parse Home.HeroImagesJson');
            }
        }

        return {
            headline: get('Home.HeroHeadline', 'Architectural Software & Enterprise Showcase.'),
            subtitle: get('Home.HeroSubtitle', 'Built with .NET 9 Clean Architecture and React 19, delivering exceptional performance, modularity, and production-grade security.'),
            tagline: get('Home.HeroTagline', 'Enterprise Agnostic Boilerplate'),
            aboutTitle: get('Home.AboutTitle', 'Engineering Systems with Excellence.'),
            aboutDescription: get('Home.AboutDescription', 'Built on domain-driven principles and modern fullstack tooling, providing an extensible and secure foundation for enterprise applications.'),
            aboutImageUrl: get('Home.AboutImageUrl', '/About_Section.webp'),
            heroImages,
            statsYears: get('Home.StatsYears', stats[0]?.value || '15+'),
            statsProjects: get('Home.StatsProjects', stats[1]?.value || '10+'),
            statsWilayas: get('Home.StatsWilayas', stats[2]?.value || '3'),
            statsQuality: get('Home.StatsQuality', stats[3]?.value || '100%'),
        };
    }, [get, settings]);

    const residencesInfo = useMemo(() => ({
        heroImage: get('Residences.HeroImage', '/hero-residence-placeholder.webp'),
        badge: get('Residences.Badge', 'Collection Signature'),
        heroTitle: get('Residences.HeroTitle', 'Enterprise Catalog &'),
        heroTitleAccent: get('Residences.HeroTitleAccent', 'Platform Modules.'),
        heroSubtitle: get('Residences.HeroSubtitle', 'Explore our modular portfolio of platform components and architectural solutions.'),
        statProjectsLabel: get('Residences.StatProjectsLabel', 'Modules Deployed'),
        stat2Value: get('Residences.Stat2Value', '100%'),
        stat2Label: get('Residences.Stat2Label', 'Clean Architecture'),
        stat3Value: get('Residences.Stat3Value', '3'),
        stat3Label: get('Residences.Stat3Label', 'Cloud Zones'),
        stat4Value: get('Residences.Stat4Value', 'RBAC'),
        stat4Label: get('Residences.Stat4Label', 'Permission Security'),
        guaranteesBadge: get('Residences.GuaranteesBadge', 'Enterprise Reliability'),
        guaranteesTitle: get('Residences.GuaranteesTitle', 'Build and Scale with Enterprise Confidence.'),
        guaranteesDescription: get('Residences.GuaranteesDescription', 'We place modular architecture, data integrity, and operational resilience at the core of every deployment.'),
    }), [get]);

    const aboutInfo = useMemo(() => {
        let quotes: AboutQuote[] = aboutValues;
        const rawQuotes = settings['Home.AboutQuotesJson'];
        if (rawQuotes) {
            try {
                const parsed = JSON.parse(rawQuotes);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    quotes = parsed;
                }
            } catch {
                console.warn('Failed to parse Home.AboutQuotesJson');
            }
        }

        let pillars: AboutPillar[] = DEFAULT_ABOUT_PILLARS;
        const rawPillars = settings['About.PillarsJson'];
        if (rawPillars) {
            try {
                const parsed = JSON.parse(rawPillars);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    pillars = parsed;
                }
            } catch {
                console.warn('Failed to parse About.PillarsJson');
            }
        }

        let programSpecs: AboutProgramSpec[] = DEFAULT_ABOUT_PROGRAM_SPECS;
        const rawSpecs = settings['About.ProgramSpecsJson'];
        if (rawSpecs) {
            try {
                const parsed = JSON.parse(rawSpecs);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    programSpecs = parsed;
                }
            } catch {
                console.warn('Failed to parse About.ProgramSpecsJson');
            }
        }

        return {
            // Homepage About section
            badge: get('Home.AboutBadge', 'About Us'),
            title: get('Home.AboutTitle', 'Engineering Systems with Excellence.'),
            description: get('Home.AboutDescription', 'Built on domain-driven principles and modern fullstack tooling, providing an extensible and secure foundation for enterprise applications.'),
            imageUrl: get('Home.AboutImageUrl', '/About_Section.webp'),
            buttonText: get('Home.AboutButtonText', 'Discover Platform'),
            buttonLink: get('Home.AboutButtonLink', '/about'),
            quotes: quotes.map((q) => resolveItemTranslation(q, language)),
            values: quotes.map((q) => resolveItemTranslation(q, language)),

            // Dedicated /about Page Content
            // 1. Hero
            heroBadge: get('About.HeroBadge', 'Enterprise Standards & Excellence'),
            heroTitle: get('About.HeroTitle', 'A Modern Engineering Foundation'),
            heroSubtitle: get('About.HeroSubtitle', get('About.Mission', 'Deliver high-reliability, modular enterprise software solutions designed for scalability and long-term maintainability.')),

            // 2. Core Narrative / Philosophy
            storyBadge: get('About.StoryBadge', 'Our Philosophy'),
            storyTitle: get('About.StoryTitle', 'Building resilient software designed to scale across organizations.'),
            storyDescription: get('About.StoryDescription', 'Rooted in software craft, our platform unifies developer velocity with enterprise-grade operational guarantees.'),
            storyImageUrl: get('About.StoryImageUrl', '/hero-residence-placeholder.webp'),
            legalBadge: get('About.LegalBadge', 'Security & Compliance Guarantees'),
            philosophy: get('About.Philosophy', 'Every component is engineered with strict adherence to architectural separation, comprehensive automated testing, and secure data handling.'),
            architectLabel: get('About.ArchitectLabel', 'Engineering Studio'),
            architect: get('About.Architect', 'Architecture & Engineering Team'),
            mission: get('About.Mission', 'Deliver high-reliability, modular enterprise software solutions designed for scalability and long-term maintainability.'),

            // 3. Stats Strip
            statsYears: get('About.Stat1Value') || heroInfo.statsYears,
            stat1Label: get('About.Stat1Label', 'Years of Experience'),
            statsProjects: get('About.Stat2Value') || heroInfo.statsProjects,
            stat2Label: get('About.Stat2Label', 'Solutions Delivered'),
            statsWilayas: get('About.Stat3Value') || heroInfo.statsWilayas,
            stat3Label: get('About.Stat3Label', 'Deployment Zones'),
            statsQuality: get('About.Stat4Value') || heroInfo.statsQuality,
            stat4Label: get('About.Stat4Label', 'Compliance & SLA'),

            // 4. Pillars
            pillarsBadge: get('About.PillarsBadge', 'Engineering Craft'),
            pillarsTitle: get('About.PillarsTitle', 'Enterprise Architectural Principles'),
            pillars: pillars.map((p) => resolveItemTranslation(p, language)),

            // 5. Featured Program
            programBadge: get('About.ProgramBadge', 'Reference Architecture'),
            programTitle: get('About.ProgramTitle', 'Enterprise Reference Implementation'),
            programDescription: get('About.ProgramDescription', 'A showcase of modular domain modeling, extensible schema definitions, and production-ready enterprise workflows.'),
            programSpecs: programSpecs.map((s) => resolveItemTranslation(s, language)),
            ctaPrimaryText: get('About.CtaPrimaryText', 'Explore Catalog'),
            ctaPrimaryLink: get('About.CtaPrimaryLink', '/catalog'),
            ctaSecondaryText: get('About.CtaSecondaryText', 'Contact Us'),
            ctaSecondaryLink: get('About.CtaSecondaryLink', '/contact'),

            // 6. SEO
            seoTitle: get('About.SeoTitle', `About | ${companyInfo.name}`),
            seoDescription: get('About.SeoDescription', 'Enterprise application boilerplate engineered with Clean Architecture and React 19.')
        };
    }, [get, settings, heroInfo, companyInfo, language]);

    const locationsInfo = useMemo(() => {
        const title = get('Locations.Title', 'Scalable Multi-Region Infrastructure');
        const subtitle = get('Locations.Subtitle', 'Deployment Topology');
        const description = get('Locations.Description', 'Our platform is designed to deploy seamlessly across global data centers and local enterprise hosting environments.');
        const imageUrl = get('Locations.ImageUrl', '/location.webp');

        let items = DEFAULT_LOCATIONS;
        const rawJson = settings['Locations.ItemsJson'];
        if (rawJson) {
            try {
                const parsed = JSON.parse(rawJson);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    items = parsed;
                }
            } catch {
                console.warn('Failed to parse Locations.ItemsJson');
            }
        }

        return {
            title,
            subtitle,
            description,
            imageUrl,
            items: items.map((item) => resolveItemTranslation(item, language))
        };
    }, [get, settings, language]);

    const newsArticles = useMemo<SiteArticle[]>(() => {
        const rawJson = settings['News.ArticlesJson'];
        let base = DEFAULT_ARTICLES;
        if (rawJson) {
            try {
                const parsed = JSON.parse(rawJson);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    base = parsed;
                }
            } catch {
                console.warn('Failed to parse News.ArticlesJson, returning default articles');
            }
        }
        return base.map((art) => resolveItemTranslation(art, language));
    }, [settings, language]);

    const regionalInfo = useMemo(() => ({
        language: get('Regional.Language', 'en'),
        enabledLanguages: parseEnabledLanguagesList(settings['Regional.EnabledLanguages']),
        currency: get('Regional.Currency', 'USD'),
        dateFormat: get('Regional.DateFormat', 'DD/MM/YYYY'),
    }), [get, settings]);

    const campaignInfo = useMemo(() => {
        const rawBadge = get('Campaign.DefaultOfferName', 'Special Offer');
        return {
            defaultOfferName: rawBadge,
            getEffectiveOfferName: (custom?: string | null) =>
                custom && custom.trim() ? custom.trim() : rawBadge
        };
    }, [get]);

    const seoInfo = useMemo(() => {
        const parseCsv = (key: string, fallback: string[]): string[] => {
            const raw = getResolvedSettingValue(settings, key, language, '');
            if (!raw || !raw.trim()) return fallback;
            return raw.split(',').map(s => s.trim()).filter(Boolean);
        };

        return {
            baseUrl: get('seoBaseUrl', get('Company.Website', '')),
            googleVerification: get('seoGoogleVerification', ''),
            globalKeywords: parseCsv('seoGlobalKeywords', [
                'enterprise platform',
                'modular architecture',
                'scalable solutions',
                'clean architecture',
            ]),
            focusRegions: parseCsv('seoFocusNeighborhoods', [
                'Global Cloud',
                'Europe & MENA',
                'North America',
            ]),
            brandAliases: parseCsv('seoBrandAliases', []),
            googleReviewUrl: get('seoGoogleReviewUrl', ''),
            routes: {
                homeTitle: get('seoTitleHome', ''),
                homeDesc: get('seoDescHome', ''),
                catalogTitle: get('seoTitleCatalog', get('seoTitleResidences', '')),
                catalogDesc: get('seoDescCatalog', get('seoDescResidences', '')),
                aboutTitle: get('seoTitleAbout', ''),
                aboutDesc: get('seoDescAbout', ''),
                actualitesTitle: get('seoTitleActualites', ''),
                actualitesDesc: get('seoDescActualites', ''),
                contactTitle: get('seoTitleContact', ''),
                contactDesc: get('seoDescContact', ''),
            },
        };
    }, [get, settings, language]);

    return {
        settings,
        isLoading,
        error,
        get,
        companyInfo,
        regionalInfo,
        campaignInfo,
        seoInfo,
        heroInfo,
        residencesInfo,
        aboutInfo,
        locationsInfo,
        newsArticles,
        reload
    };
}
