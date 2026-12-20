import React from 'react';
import { Quote, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AboutPillar, AboutProgramSpec } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { AboutHeroSection } from './About/AboutHeroSection';
import { AboutStorySection } from './About/AboutStorySection';
import { AboutStatsSection } from './About/AboutStatsSection';
import { AboutPillarsSection } from './About/AboutPillarsSection';
import { AboutProgramSection } from './About/AboutProgramSection';
import { AboutSeoSection } from './About/AboutSeoSection';

interface AboutTabProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
    onNavigateToHero: () => void;
    onOpenMediaPicker: () => void;
    pillars: AboutPillar[];
    setPillars: React.Dispatch<React.SetStateAction<AboutPillar[]>>;
    specs: AboutProgramSpec[];
    setSpecs: React.Dispatch<React.SetStateAction<AboutProgramSpec[]>>;
}

export const AboutTab: React.FC<AboutTabProps> = ({
    settings,
    onFieldChange,
    editLang = 'en',
    onNavigateToHero,
    onOpenMediaPicker,
    pillars,
    setPillars,
    specs,
    setSpecs
}) => {
    const { t } = useTranslation();

    return (
        <div className="space-y-6">
            {/* Information Banner regarding Homepage About section */}
            <div className="bg-secondary/5 border border-secondary/20 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-secondary/15 flex items-center justify-center shrink-0 text-secondary">
                        <Quote className="w-5 h-5" />
                    </div>
                    <div>
                        <h4 className="text-sm font-heading font-bold text-text-heading">
                            {t('siteContent.about.homeBannerTitle')}
                        </h4>
                        <p className="text-xs text-text-caption mt-0.5">
                            {t('siteContent.about.homeBannerDesc')}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onNavigateToHero}
                    className="px-4 py-2 text-xs font-bold text-secondary-foreground bg-secondary hover:brightness-110 rounded-xl inline-flex items-center gap-2 shadow-sm transition-all shrink-0"
                >
                    <Sparkles className="w-3.5 h-3.5" />
                    {t('siteContent.about.goToHomeBtn')}
                </button>
            </div>

            {/* 1. Hero & Mission */}
            <AboutHeroSection
                settings={settings}
                onFieldChange={onFieldChange}
                editLang={editLang}
            />

            {/* 2. Story, Philosophy & Partner Architect */}
            <AboutStorySection
                settings={settings}
                onFieldChange={onFieldChange}
                onOpenMediaPicker={onOpenMediaPicker}
                editLang={editLang}
            />

            {/* 3. Stats Strip */}
            <AboutStatsSection
                settings={settings}
                onFieldChange={onFieldChange}
                editLang={editLang}
            />

            {/* 4. Pillars & Commitments */}
            <AboutPillarsSection
                settings={settings}
                onFieldChange={onFieldChange}
                editLang={editLang}
                pillars={pillars}
                setPillars={setPillars}
            />

            {/* 5. Featured Program & Specs */}
            <AboutProgramSection
                settings={settings}
                onFieldChange={onFieldChange}
                editLang={editLang}
                specs={specs}
                setSpecs={setSpecs}
            />

            {/* 6. SEO Metadata */}
            <AboutSeoSection
                settings={settings}
                onFieldChange={onFieldChange}
                editLang={editLang}
            />
        </div>
    );
};
