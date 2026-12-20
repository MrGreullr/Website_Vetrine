import {
    ALL_SUPPORTED_LANGUAGES,
    type SupportedLang,
} from '@/stores/language.store';

export interface ThemeLogoVariant {
    light?: string;
    dark?: string;
}

export type LogoVariantsMap = Partial<Record<SupportedLang | 'default', ThemeLogoVariant>>;

export function parseLogoVariants(raw?: string | null): LogoVariantsMap {
    if (!raw || !raw.trim()) return {};
    try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed as LogoVariantsMap;
        }
    } catch {
        // Ignore malformed JSON and fall back cleanly
    }
    return {};
}

export function resolveLogoVariantUrl(
    variants: LogoVariantsMap | undefined,
    fallbackLogoUrl: string | undefined,
    lang: SupportedLang,
    mode: 'light' | 'dark'
): string {
    const langEntry = variants?.[lang];
    const fromLangMode = langEntry?.[mode]?.trim();
    if (fromLangMode) return fromLangMode;

    const fromLangAlt = (mode === 'dark' ? langEntry?.light : langEntry?.dark)?.trim();
    if (fromLangAlt) return fromLangAlt;

    const defaultEntry = variants?.default;
    const fromDefaultMode = defaultEntry?.[mode]?.trim();
    if (fromDefaultMode) return fromDefaultMode;

    const fromDefaultAlt = (mode === 'dark' ? defaultEntry?.light : defaultEntry?.dark)?.trim();
    if (fromDefaultAlt) return fromDefaultAlt;

    const cleanFallback = fallbackLogoUrl?.trim();
    if (cleanFallback && cleanFallback !== '/logo.svg' && cleanFallback !== '/logo-light.svg') {
        return cleanFallback;
    }

    return mode === 'light' ? '/logo-light.svg' : '/logo.svg';
}

export function buildLocalizedKey(baseKey: string, lang: SupportedLang): string {
    return `${baseKey}::${lang}`;
}

export function getAdminLocalizedInput(
    settings: Record<string, string>,
    baseKey: string,
    lang: SupportedLang
): string {
    const suffixed = settings[buildLocalizedKey(baseKey, lang)];
    if (suffixed !== undefined) return suffixed;
    if (lang === 'en') return settings[baseKey] ?? '';
    return '';
}

export function getResolvedSettingValue(
    settings: Record<string, string>,
    baseKey: string,
    lang: SupportedLang,
    fallback: string = ''
): string {
    const langVal = settings[buildLocalizedKey(baseKey, lang)];
    if (langVal && langVal.trim().length > 0) return langVal;
    const baseVal = settings[baseKey];
    if (baseVal && baseVal.trim().length > 0) return baseVal;
    return fallback;
}

export function applyAdminLocalizedFieldChange(
    prev: Record<string, string>,
    baseKey: string,
    lang: SupportedLang,
    value: string
): Record<string, string> {
    const next: Record<string, string> = {
        ...prev,
        [buildLocalizedKey(baseKey, lang)]: value,
    };
    if (lang === 'en' || !prev[baseKey]) {
        next[baseKey] = value;
    }
    return next;
}

export function hasAnyTranslationForKey(
    settings: Record<string, string>,
    baseKey: string,
    lang: SupportedLang
): boolean {
    const val = settings[buildLocalizedKey(baseKey, lang)];
    if (val && val.trim().length > 0) return true;
    return lang === 'en' && Boolean(settings[baseKey]?.trim());
}

export interface LocalizedRecordWithTranslations<T extends object> {
    translations?: Partial<Record<SupportedLang, Partial<T>>>;
}

export function resolveItemTranslation<T extends object>(
    item: T & LocalizedRecordWithTranslations<T>,
    lang: SupportedLang
): T {
    const tr = item.translations?.[lang];
    if (!tr) return item;
    const merged = { ...item };
    for (const [k, v] of Object.entries(tr)) {
        if (typeof v === 'string' && v.trim().length > 0) {
            (merged as Record<string, unknown>)[k] = v;
        }
    }
    return merged;
}

export function readItemFieldForLang<T extends object>(
    item: T & LocalizedRecordWithTranslations<T>,
    field: keyof T & string,
    lang: SupportedLang
): string {
    const trVal = (item.translations?.[lang] as Record<string, unknown> | undefined)?.[field];
    if (typeof trVal === 'string') return trVal;
    if (lang === 'en') {
        const baseVal = (item as Record<string, unknown>)[field];
        return typeof baseVal === 'string' ? baseVal : '';
    }
    return '';
}

export function writeItemFieldForLang<T extends object>(
    item: T & LocalizedRecordWithTranslations<T>,
    field: keyof T & string,
    lang: SupportedLang,
    value: string
): T & LocalizedRecordWithTranslations<T> {
    const currentLangMap = { ...(item.translations?.[lang] || {}), [field]: value };
    const next: T & LocalizedRecordWithTranslations<T> = {
        ...item,
        translations: {
            ...(item.translations || {}),
            [lang]: currentLangMap,
        },
    };
    if (lang === 'en' || !String((item as Record<string, unknown>)[field] || '').trim()) {
        (next as Record<string, unknown>)[field] = value;
    }
    return next;
}

export function parseEnabledLanguagesList(raw?: string | null): SupportedLang[] {
    if (!raw || !raw.trim()) return [...ALL_SUPPORTED_LANGUAGES];
    const items = raw
        .split(/[\s,;]+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is SupportedLang => s === 'fr' || s === 'en' || s === 'ar');
    const unique: SupportedLang[] = [];
    for (const item of items) {
        if (!unique.includes(item)) unique.push(item);
    }
    return unique.length > 0 ? unique : [...ALL_SUPPORTED_LANGUAGES];
}

export const NON_LOCALIZED_SETTING_KEYS = new Set<string>([
    'Home.HeroImagesJson',
    'Home.AboutImageUrl',
    'Home.AboutButtonLink',
    'Home.AboutQuotesJson',
    'Residences.HeroImage',
    'About.StoryImageUrl',
    'About.PillarsJson',
    'About.ProgramSpecsJson',
    'About.CtaPrimaryLink',
    'About.CtaSecondaryLink',
    'Locations.ImageUrl',
    'Locations.ItemsJson',
    'News.ArticlesJson',
    'Company.Phone',
    'Company.SecondaryPhone',
    'Company.Email',
    'Company.MapsUrl',
    'Company.Facebook',
    'Company.Instagram',
    'Company.LinkedIn',
    'Company.TikTok',
    'Company.Ouedkniss',
    'Company.WhatsApp',
    'Company.Website',
    'Company.RC',
    'Company.NIF',
    'Company.NIS',
    'Company.ArticleImposition',
    'Company.PostalCode',
    'Company.LogoUrl',
    'Company.LogoVariantsJson',
    'seoBaseUrl',
    'seoGoogleVerification',
    'seoGoogleReviewUrl',
]);

/**
 * Produces a flat Record<string, string> projection for a given editing language
 * while keeping shared non-translatable settings (URLs, phones, JSON blobs) shared.
 */
export function buildScopedSettingsView(
    settings: Record<string, string>,
    editLang: SupportedLang
): Record<string, string> {
    const view: Record<string, string> = {};
    const suffix = `::${editLang}`;

    for (const [key, value] of Object.entries(settings)) {
        if (NON_LOCALIZED_SETTING_KEYS.has(key)) {
            view[key] = value;
            continue;
        }
        if (key.includes('::')) {
            if (key.endsWith(suffix)) {
                const baseKey = key.slice(0, -suffix.length);
                view[baseKey] = value;
            }
            continue;
        }
        // Only fall back to un-suffixed legacy keys when editing default English
        if (editLang === 'en' && view[key] === undefined) {
            view[key] = value;
        }
    }

    return view;
}

