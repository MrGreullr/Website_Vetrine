import { useEffect } from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    LANGUAGE_META,
    useLanguageStore,
    type SupportedLang,
} from '@/stores/language.store';

interface ActiveLanguageTabsProps {
    activeLang: SupportedLang;
    onChange: (lang: SupportedLang) => void;
    hasValueForLang?: (lang: SupportedLang) => boolean;
    compact?: boolean;
    className?: string;
}

/**
 * Renders interactive language selector buttons strictly for currently active languages.
 * Disabled languages are never rendered. Automatically falls back if activeLang is disabled.
 */
export function ActiveLanguageTabs({
    activeLang,
    onChange,
    hasValueForLang,
    compact = false,
    className = '',
}: ActiveLanguageTabsProps) {
    const { t } = useTranslation();
    const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);

    useEffect(() => {
        if (enabledLanguages.length > 0 && !enabledLanguages.includes(activeLang)) {
            onChange(enabledLanguages[0]);
        }
    }, [enabledLanguages, activeLang, onChange]);

    const current = enabledLanguages.includes(activeLang)
        ? activeLang
        : (enabledLanguages[0] || 'en');

    return (
        <div
            className={`flex flex-wrap items-center gap-1.5 ${className}`}
            role="tablist"
            aria-label={t('common.activeLanguageFields', 'Active language fields')}
            dir="ltr"
        >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-text-caption me-1">
                <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                {!compact && <span className="hidden sm:inline">{t('common.language', 'Language')}</span>}
            </span>
            {enabledLanguages.map((code) => {
                const meta = LANGUAGE_META[code];
                const isSelected = current === code;
                const filled = hasValueForLang ? hasValueForLang(code) : false;

                return (
                    <button
                        key={code}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => onChange(code)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                            compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs min-h-[36px]'
                        } ${
                            isSelected
                                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                : 'bg-surface-floating text-text-body border-border hover:border-primary/40 hover:text-text-heading'
                        }`}
                    >
                        <span>{meta.shortLabel}</span>
                        <span className="hidden sm:inline font-medium opacity-85">
                            {meta.nativeLabel}
                        </span>
                        {filled && (
                            <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    isSelected ? 'bg-primary-foreground' : 'bg-emerald-500'
                                }`}
                                aria-hidden="true"
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function resolveActiveEditLang(
    candidate: SupportedLang,
    enabledLanguages: readonly SupportedLang[]
): SupportedLang {
    if (enabledLanguages.length === 0) return candidate;
    return enabledLanguages.includes(candidate) ? candidate : enabledLanguages[0];
}
