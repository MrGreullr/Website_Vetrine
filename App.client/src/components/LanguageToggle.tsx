import { useTranslation } from 'react-i18next';
import { Globe, MapPin } from 'lucide-react';
import {
    LANGUAGE_META,
    useLanguageStore,
    type SupportedLang,
} from '@/stores/language.store';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

export default function LanguageSwitcher() {
    const { t, i18n } = useTranslation();
    const language = useLanguageStore((s) => s.language);
    const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);
    const setLanguage = useLanguageStore((s) => s.setLanguage);
    const { companyInfo } = useSiteSettings();

    const handleSelectLanguage = (code: SupportedLang) => {
        if (!enabledLanguages.includes(code)) return;
        setLanguage(code, true);
        if (i18n.language !== code) {
            void i18n.changeLanguage(code);
        }
    };

    const hasCustomMaps =
        companyInfo.mapsUrl &&
        companyInfo.mapsUrl.startsWith('http') &&
        !companyInfo.mapsUrl.includes('example.com') &&
        !companyInfo.mapsUrl.includes('Inmaa');

    return (
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider z-40">
            {hasCustomMaps && (
                <a
                    href={companyInfo.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-surface-floating text-secondary transition-colors"
                    aria-label={companyInfo.address || 'Localisation'}
                    title={companyInfo.address || companyInfo.name}
                >
                    <MapPin className="w-4 h-4" />
                </a>
            )}

            {enabledLanguages.length <= 1 ? (
                <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-raised/80 border border-border/50 text-text-heading font-bold uppercase tracking-widest text-[11px]"
                    title={companyInfo.name}
                >
                    <Globe className="w-3.5 h-3.5 text-secondary shrink-0" />
                    <span>{(LANGUAGE_META[enabledLanguages[0] || language] || LANGUAGE_META.fr).shortLabel}</span>
                </span>
            ) : (
                <div
                    role="group"
                    aria-label={t('common.languageSwitcher', 'Language switcher')}
                    dir="ltr"
                    className="inline-flex items-center p-0.5 rounded-full bg-surface-raised/90 border border-border/60 shadow-2xs"
                >
                    {enabledLanguages.map((code) => {
                        const meta = LANGUAGE_META[code];
                        const isActive = language === code;
                        return (
                            <button
                                key={code}
                                type="button"
                                onClick={() => handleSelectLanguage(code)}
                                aria-pressed={isActive}
                                title={meta.nativeLabel}
                                className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer select-none ${
                                    isActive
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-text-caption hover:text-text-heading hover:bg-surface-floating/70'
                                }`}
                            >
                                {meta.shortLabel}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
