import { Link } from "react-router-dom";
import { useTheme } from "@/features/theme/ThemeProvider";
import { useLanguageStore } from "@/stores/language.store";
import { useSiteSettings } from "@/features/settings/useSiteSettings";

export default function Logo() {
    const { resolvedMode } = useTheme();
    const language = useLanguageStore((s) => s.language);
    const { companyInfo } = useSiteSettings();
    const logoSrc = companyInfo.resolveLogoUrl(language, resolvedMode);

    return (
        <Link
            to="/"
            className="group flex items-center shrink-0 py-1 transition-opacity duration-200 hover:opacity-90"
            aria-label={companyInfo.name || "Enterprise Platform"}
        >
            <img
                src={logoSrc}
                alt={companyInfo.name || "Enterprise Platform"}
                width={120}
                height={42}
                onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = '1';
                        img.src = resolvedMode === 'light' ? '/logo-light.svg' : '/logo.svg';
                    }
                }}
                className="h-[30px] sm:h-[36px] md:h-[42px] max-w-[116px] sm:max-w-none w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
        </Link>
    );
}
