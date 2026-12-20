import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '@/locales/en.json';
import ar from '@/locales/ar.json';
import fr from '@/locales/fr.json';

// Read initial language directly from Zustand's persisted storage
const storedData = localStorage.getItem('ds-language-storage');
let initialLang = 'en';

if (storedData) {
    try {
        const parsed = JSON.parse(storedData);
        if (parsed.state && parsed.state.language) {
            const candidate = String(parsed.state.language).trim().toLowerCase();
            const enabled: string[] = Array.isArray(parsed.state.enabledLanguages) && parsed.state.enabledLanguages.length > 0
                ? parsed.state.enabledLanguages.map((l: string) => String(l).trim().toLowerCase())
                : ['en', 'fr', 'ar'];
            if (['en', 'fr', 'ar'].includes(candidate) && enabled.includes(candidate)) {
                initialLang = candidate;
            } else if (enabled.length > 0 && ['en', 'fr', 'ar'].includes(enabled[0])) {
                initialLang = enabled[0];
            }
        }
    } catch (error) {
        console.error("Failed to parse Zustand language storage", error);
    }
}

i18n
    // Remove LanguageDetector, let Zustand drive the state
    .use(initReactI18next)
    .init({
        lng: initialLang, // Boot with Zustand's saved language
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false,
        },
        resources: {
            en: { translation: en },
            ar: { translation: ar },
            fr: { translation: fr },
        },
    });

export default i18n;