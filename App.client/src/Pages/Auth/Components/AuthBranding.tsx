import { useTranslation } from 'react-i18next';
import { useTheme } from '@/features/theme/ThemeProvider';
import { useLanguageStore } from '@/stores/language.store';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

export default function AuthBranding() {
    const { t } = useTranslation();
    const { resolvedMode } = useTheme();
    const language = useLanguageStore((s) => s.language);
    const { companyInfo } = useSiteSettings();
    const logoSrc = companyInfo.resolveLogoUrl(language, resolvedMode);

    return (
        <div className="hidden md:flex md:w-1/2 relative overflow-hidden flex-col justify-between pt-24 pb-12 ps-20 pe-12 border-e border-border select-none font-[family-name:var(--font-sans)]">
            
            {/* Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background opacity-90" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>

            {/* Branding header */}
            <div className="z-10 flex flex-col items-start gap-5">
                <img 
                    src={logoSrc} 
                    alt={companyInfo.name || "Enterprise Platform"} 
                    onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                            img.dataset.fallbackApplied = '1';
                            img.src = resolvedMode === 'light' ? '/logo-light.svg' : '/logo.svg';
                        }
                    }}
                    className="w-36 md:w-44 h-auto object-contain opacity-95" 
                />
                <div>
                    <span className="text-xl font-[family-name:var(--font-heading)] font-medium text-text-heading block">
                        {t('auth.branding.title', 'Enterprise Portal')}
                    </span>
                    <span className="text-[10px] block text-secondary font-bold uppercase tracking-[0.2em] mt-1.5">
                        {t('auth.branding.subtitle', 'Secure Access')}
                    </span>
                </div>
            </div>

            {/* Narrative / Boilerplate Quote */}
            <div className="z-10 my-auto max-w-md space-y-6">
                <div className="space-y-4">
                    <h1 className="text-3xl md:text-4xl font-[family-name:var(--font-heading)] text-text-heading leading-tight">
                        {t('auth.branding.heading', "Engineered for security, performance, and scale.")}
                    </h1>
                    <p className="text-text-body text-sm leading-relaxed font-light">
                        {t('auth.branding.description', "Log in to access your administrative workspace, manage platform settings, inspect transactional audit logs, and monitor system resources.")}
                    </p>
                </div>
            </div>

            {/* Footer info */}
            <div className="z-10 flex items-center justify-between text-[10px] text-text-caption uppercase tracking-wider font-semibold">
                <span>&copy; {new Date().getFullYear()} {companyInfo.name || 'ENTERPRISE PLATFORM'}. {t('auth.branding.copyright', 'ALL RIGHTS RESERVED.')}</span>
            </div>
        </div>
    );
}
