import apiClient from '@/api/axiosInterceptor';
import type { SupportedLang } from '@/stores/language.store';

export interface SiteArticle {
    id: string;
    title: string;
    category: string;
    date: string;
    summary: string;
    content: string;
    imageUrl?: string;
    hasDiscountBadge?: boolean;
    discountBadgeText?: string;
    translations?: Partial<Record<SupportedLang, {
        title?: string;
        category?: string;
        date?: string;
        summary?: string;
        content?: string;
        discountBadgeText?: string;
    }>>;
}

export function getArticleSlug(article: Pick<SiteArticle, 'id' | 'title'>): string {
    const raw = (article.title || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return raw || article.id;
}

export interface LocationItem {
    city: string;
    description: string;
    highlight?: string;
    translations?: Partial<Record<SupportedLang, {
        city?: string;
        description?: string;
        highlight?: string;
    }>>;
}

export interface AboutQuote {
    title: string;
    text: string;
    author?: string;
    translations?: Partial<Record<SupportedLang, {
        title?: string;
        text?: string;
        author?: string;
    }>>;
}

export interface AboutPillar {
    number?: string;
    title: string;
    description: string;
    translations?: Partial<Record<SupportedLang, {
        title?: string;
        description?: string;
    }>>;
}

export interface AboutProgramSpec {
    label: string;
    value: string;
    translations?: Partial<Record<SupportedLang, {
        label?: string;
        value?: string;
    }>>;
}

export const DEFAULT_ABOUT_PILLARS: AboutPillar[] = [
    {
        number: "01",
        title: "Clean Architecture & Modularity",
        description: "Systems engineered around Clean Architecture principles isolating domain rules, application use-cases, and infrastructure adapters.",
        translations: {
            en: {
                title: "Clean Architecture & Modularity",
                description: "Systems engineered around Clean Architecture principles isolating domain rules, application use-cases, and infrastructure adapters.",
            },
            fr: {
                title: "Conception Architecturale & Modularité",
                description: "Systèmes conçus selon les principes de Clean Architecture pour séparer strictement les entités métier, l'infrastructure et les interfaces.",
            },
            ar: {
                title: "الهندسة النظيفة والمعيارية",
                description: "أنظمة مصممة وفق مبادئ الهندسة النظيفة لفصل قواعد النطاق وحالات الاستخدام ومحولات البنية التحتية بدقة.",
            },
        },
    },
    {
        number: "02",
        title: "High Availability & Native Performance",
        description: "Optimized media pipelines, adaptive compression, and instant CSS token hydration for zero-latency first paint.",
        translations: {
            en: {
                title: "High Availability & Native Performance",
                description: "Optimized media pipelines, adaptive compression, and instant CSS token hydration for zero-latency first paint.",
            },
            fr: {
                title: "Haute Disponibilité & Performance Native",
                description: "Optimisation des flux médias, compression adaptative et hydratation instantanée des jetons visuels pour un premier rendu sans latence.",
            },
            ar: {
                title: "التوافر العالي والأداء الفائق",
                description: "تحسين تدفقات الوسائط والضغط التكيفي وتطبيق سمات العرض فوراً لأول ظهور بدون أي تأخير.",
            },
        },
    },
    {
        number: "03",
        title: "Security & Transactional Auditing",
        description: "Permission-based RBAC authorization, secure JWT rotation, and immutable transactional outbox auditing.",
        translations: {
            en: {
                title: "Security & Transactional Auditing",
                description: "Permission-based RBAC authorization, secure JWT rotation, and immutable transactional outbox auditing.",
            },
            fr: {
                title: "Sécurité & Audit Transactionnel",
                description: "Contrôle d'accès par permissions (RBAC), rotation sécurisée des jetons JWT et traçabilité complète des mutations via Outbox.",
            },
            ar: {
                title: "الأمان والتدقيق التلقائي للمعاملات",
                description: "تحكم دقيق في الصلاحيات، وتدوير آمن لرموز JWT، وتتبع كامل للتعديلات عبر سجل Outbox.",
            },
        },
    },
];

export const DEFAULT_ABOUT_PROGRAM_SPECS: AboutProgramSpec[] = [
    {
        label: "Backend Core",
        value: ".NET 9 Minimal APIs",
        translations: {
            en: { label: "Backend Core", value: ".NET 9 Minimal APIs" },
            fr: { label: "Cœur Backend", value: ".NET 9 Minimal APIs" },
            ar: { label: "النواة الخلفية", value: ".NET 9 Minimal APIs" },
        },
    },
    {
        label: "Frontend",
        value: "React 19 + TypeScript",
        translations: {
            en: { label: "Frontend", value: "React 19 + TypeScript" },
            fr: { label: "Interface Frontend", value: "React 19 + TypeScript" },
            ar: { label: "الواجهة الأمامية", value: "React 19 + TypeScript" },
        },
    },
    {
        label: "Persistence",
        value: "SQL Server & PostgreSQL",
        translations: {
            en: { label: "Persistence", value: "SQL Server & PostgreSQL" },
            fr: { label: "Persistance", value: "SQL Server & PostgreSQL" },
            ar: { label: "قواعد البيانات", value: "SQL Server وPostgreSQL" },
        },
    },
    {
        label: "Media Storage",
        value: "Local / S3 / Azure Blob",
        translations: {
            en: { label: "Media Storage", value: "Local / S3 / Azure Blob" },
            fr: { label: "Stockage Média", value: "Local / S3 / Azure Blob" },
            ar: { label: "تخزين الوسائط", value: "محلي / S3 / Azure Blob" },
        },
    },
    {
        label: "Theming",
        value: "5 Presets + Dynamic Studio",
        translations: {
            en: { label: "Theming", value: "5 Presets + Dynamic Studio" },
            fr: { label: "Thématisation", value: "5 Presets + Studio Dynamique" },
            ar: { label: "السمات والهوية", value: "5 سمات جاهزة + استوديو ديناميكي" },
        },
    },
    {
        label: "Governance",
        value: "RBAC & Audit Trail",
        translations: {
            en: { label: "Governance", value: "RBAC & Audit Trail" },
            fr: { label: "Gouvernance", value: "RBAC & Journal d'Audit" },
            ar: { label: "الحوكمة", value: "صلاحيات RBAC وسجل التدقيق" },
        },
    },
];

export const DEFAULT_ABOUT_QUOTES: AboutQuote[] = [
    {
        title: "Enduring Software Vision",
        text: "Design every platform as a sustainable modular core ready to adopt any business domain without friction.",
        translations: {
            en: {
                title: "Enduring Software Vision",
                text: "Design every platform as a sustainable modular core ready to adopt any business domain without friction.",
            },
            fr: {
                title: "Une vision pérenne de l'ingénierie",
                text: "Concevoir chaque plateforme comme un socle modulaire durable, capable d'adopter n'importe quelle identité métier sans friction.",
            },
            ar: {
                title: "رؤية هندسية مستدامة",
                text: "تصميم كل منصة كنواة معيارية مستدامة قادرة على تبني أي هوية قطاعية بسلاسة ومرونة.",
            },
        },
    },
    {
        title: "Technical Rigor & Decoupling",
        text: "Unite architectural precision, comprehensive automated tests, and hardened security across every layer.",
        translations: {
            en: {
                title: "Technical Rigor & Decoupling",
                text: "Unite architectural precision, comprehensive automated tests, and hardened security across every layer.",
            },
            fr: {
                title: "Exigence technique & découplage",
                text: "Allier rigueur architecturale, tests automatisés complets et sécurité renforcée à chaque couche applicative.",
            },
            ar: {
                title: "دقة تقنية وفصل الطبقات",
                text: "الجمع بين الصرامة المعمارية والاختبارات الشاملة والحماية الأمنية في كل طبقة برمجية.",
            },
        },
    },
    {
        title: "Seamless User & Admin Experience",
        text: "Deliver a responsive, accessible public showcase paired with a centralized, multilingual administration hub.",
        translations: {
            en: {
                title: "Seamless User & Admin Experience",
                text: "Deliver a responsive, accessible public showcase paired with a centralized, multilingual administration hub.",
            },
            fr: {
                title: "Maîtrise de l'expérience utilisateur",
                text: "Offrir une vitrine publique fluide et accessible ainsi qu'un backoffice d'administration centralisé et réactif.",
            },
            ar: {
                title: "تجربة مستخدم وإدارة متكاملة",
                text: "توفير واجهة عرض سريعة وسهلة الوصول مقترنة بلوحة إدارة مركزية ومتعددة اللغات.",
            },
        },
    },
];

export const DEFAULT_HERO_SLIDES: string[] = [
    '/hero-residence-placeholder.webp',
    '/Living_dining room.webp',
    '/Bedroom_workspace_nook_02.webp',
    '/bedroom.webp',
    '/03.webp',
];

export const siteSettingsService = {
    /**
     * Public endpoint to fetch site settings for anonymous visitors
     */
    getPublicSettings: async (): Promise<Record<string, string>> => {
        const response = await apiClient.get<Record<string, string>>('/public/site-settings');
        return response.data;
    },

    /**
     * Admin endpoint to fetch all settings
     */
    getAdminSettings: async (): Promise<Record<string, string>> => {
        const response = await apiClient.get<Record<string, string>>('/settings/site-settings');
        return response.data;
    },

    /**
     * Admin endpoint to bulk update settings
     */
    updateAdminSettings: async (settings: Record<string, string>): Promise<void> => {
        await apiClient.put('/settings/site-settings', settings);
    }
};
