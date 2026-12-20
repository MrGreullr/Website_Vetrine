import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SupportedLang = 'fr' | 'en' | 'ar';
export type Language = SupportedLang;
export type Direction = 'ltr' | 'rtl';

export const ALL_SUPPORTED_LANGUAGES: readonly SupportedLang[] = ['en', 'fr', 'ar'] as const;

export const LANGUAGE_META: Record<
    SupportedLang,
    { code: SupportedLang; shortLabel: string; nativeLabel: string; dir: Direction }
> = {
    en: { code: 'en', shortLabel: 'EN', nativeLabel: 'English', dir: 'ltr' },
    fr: { code: 'fr', shortLabel: 'FR', nativeLabel: 'Français', dir: 'ltr' },
    ar: { code: 'ar', shortLabel: 'AR', nativeLabel: 'العربية', dir: 'rtl' },
};

export function normalizeLang(raw?: string | null, fallback: SupportedLang = 'en'): SupportedLang {
    const clean = (raw || '').trim().toLowerCase();
    if (clean === 'fr' || clean === 'en' || clean === 'ar') return clean;
    if (clean.startsWith('fr')) return 'fr';
    if (clean.startsWith('en')) return 'en';
    if (clean.startsWith('ar')) return 'ar';
    return fallback;
}

export function resolveDirection(lang: SupportedLang): Direction {
    return lang === 'ar' ? 'rtl' : 'ltr';
}

export function sanitizeEnabledLanguages(langs?: ReadonlyArray<string> | null): SupportedLang[] {
    if (!langs || langs.length === 0) return [...ALL_SUPPORTED_LANGUAGES];
    const set: SupportedLang[] = [];
    for (const item of langs) {
        const clean = (item || '').trim().toLowerCase();
        if ((clean === 'fr' || clean === 'en' || clean === 'ar') && !set.includes(clean)) {
            set.push(clean);
        }
    }
    return set.length > 0 ? set : [...ALL_SUPPORTED_LANGUAGES];
}

function applyDocumentLang(lang: SupportedLang) {
    if (typeof document !== 'undefined') {
        document.documentElement.lang = lang;
        document.documentElement.dir = resolveDirection(lang);
    }
}

interface LanguageState {
    language: SupportedLang;
    direction: Direction;
    enabledLanguages: SupportedLang[];
    defaultLanguage: SupportedLang;
    hasManualSelection: boolean;
    setLanguage: (lang: SupportedLang, markManual?: boolean) => void;
    toggleLanguage: () => void;
    setLanguagePolicy: (enabled: ReadonlyArray<string>, defaultLang: string) => void;
}

export const useLanguageStore = create<LanguageState>()(
    persist(
        (set, get) => ({
            language: 'en',
            direction: 'ltr',
            enabledLanguages: [...ALL_SUPPORTED_LANGUAGES],
            defaultLanguage: 'en',
            hasManualSelection: false,
            setLanguage: (lang, markManual = true) => {
                const { enabledLanguages } = get();
                const normalized = normalizeLang(lang, enabledLanguages[0] || 'en');
                const safeTarget = enabledLanguages.includes(normalized)
                    ? normalized
                    : (enabledLanguages[0] || 'en');
                applyDocumentLang(safeTarget);
                set({
                    language: safeTarget,
                    direction: resolveDirection(safeTarget),
                    hasManualSelection: markManual ? true : get().hasManualSelection,
                });
            },
            toggleLanguage: () => {
                const { language, enabledLanguages } = get();
                if (enabledLanguages.length <= 1) return;
                const currentIdx = enabledLanguages.indexOf(language);
                const nextLang = enabledLanguages[(currentIdx + 1) % enabledLanguages.length];
                applyDocumentLang(nextLang);
                set({
                    language: nextLang,
                    direction: resolveDirection(nextLang),
                    hasManualSelection: true,
                });
            },
            setLanguagePolicy: (enabled, defaultLang) => {
                const safeEnabled = sanitizeEnabledLanguages(enabled);
                const normalizedDefault = normalizeLang(defaultLang, safeEnabled[0]);
                const safeDefault = safeEnabled.includes(normalizedDefault) ? normalizedDefault : safeEnabled[0];
                const { language, hasManualSelection } = get();

                let nextLang = language;
                if (!safeEnabled.includes(nextLang)) {
                    nextLang = safeDefault;
                } else if (!hasManualSelection) {
                    nextLang = safeDefault;
                }

                applyDocumentLang(nextLang);
                set({
                    enabledLanguages: safeEnabled,
                    defaultLanguage: safeDefault,
                    language: nextLang,
                    direction: resolveDirection(nextLang),
                });
            },
        }),
        {
            name: 'ds-language-storage',
            partialize: (state) => ({
                language: state.language,
                direction: state.direction,
                enabledLanguages: state.enabledLanguages,
                defaultLanguage: state.defaultLanguage,
                hasManualSelection: state.hasManualSelection,
            }),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    const safeEnabled = sanitizeEnabledLanguages(state.enabledLanguages);
                    const safeDefault = safeEnabled.includes(state.defaultLanguage)
                        ? state.defaultLanguage
                        : safeEnabled[0];
                    const safeLang = safeEnabled.includes(state.language) ? state.language : safeDefault;
                    state.enabledLanguages = safeEnabled;
                    state.defaultLanguage = safeDefault;
                    state.language = safeLang;
                    state.direction = resolveDirection(safeLang);
                    applyDocumentLang(safeLang);
                }
            },
        }
    )
);
