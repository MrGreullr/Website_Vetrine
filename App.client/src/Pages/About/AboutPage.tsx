import { useSiteSettings } from '@/features/settings/useSiteSettings';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

import { AboutHero } from './Components/AboutHero';
import { AboutManifesto } from './Components/AboutManifesto';
import { AboutFiguresAndPillars } from './Components/AboutFiguresAndPillars';
import { AboutFlagshipShowcase } from './Components/AboutFlagshipShowcase';
import { AboutShowroomInvitation } from './Components/AboutShowroomInvitation';

export default function AboutPage() {
    const { aboutInfo, companyInfo, seoInfo } = useSiteSettings();

    return (
        <div className="min-h-screen bg-background text-text-body font-sans selection:bg-secondary/30 selection:text-secondary-foreground">
            <SeoHelmet
                meta={{
                    ...seoConfig.about({
                        brandName: companyInfo.name,
                        baseUrl: seoInfo.baseUrl,
                        knowsAbout: seoInfo.globalKeywords,
                        customTitle: seoInfo.routes.aboutTitle || aboutInfo.seoTitle,
                        customDescription: seoInfo.routes.aboutDesc || aboutInfo.seoDescription,
                        globalKeywords: seoInfo.globalKeywords,
                        googleVerification: seoInfo.googleVerification,
                    }),
                    ogImage: aboutInfo.storyImageUrl || '/About_Section.webp',
                }}
            />

            {/* 1. Cinematic Monograph Hero Header */}
            <AboutHero
                heroBadge={aboutInfo.heroBadge}
                heroTitle={aboutInfo.heroTitle}
                heroSubtitle={aboutInfo.heroSubtitle}
                bgImage={aboutInfo.storyImageUrl || '/About_Section.webp'}
            />

            {/* 2. Architectural Manifesto & Dual-Frame Spread */}
            <AboutManifesto
                storyBadge={aboutInfo.storyBadge}
                storyTitle={aboutInfo.storyTitle}
                storyDescription={aboutInfo.storyDescription}
                storyImageUrl={aboutInfo.storyImageUrl}
                legalBadge={aboutInfo.legalBadge}
                philosophy={aboutInfo.philosophy}
                architectLabel={aboutInfo.architectLabel}
                architect={aboutInfo.architect}
                quotes={aboutInfo.quotes}
            />

            {/* 3. Architectural Key Figures & Technical Tablets */}
            <AboutFiguresAndPillars
                statsYears={aboutInfo.statsYears}
                stat1Label={aboutInfo.stat1Label}
                statsProjects={aboutInfo.statsProjects}
                stat2Label={aboutInfo.stat2Label}
                statsWilayas={aboutInfo.statsWilayas}
                stat3Label={aboutInfo.stat3Label}
                statsQuality={aboutInfo.statsQuality}
                stat4Label={aboutInfo.stat4Label}
                pillarsBadge={aboutInfo.pillarsBadge}
                pillarsTitle={aboutInfo.pillarsTitle}
                pillars={aboutInfo.pillars}
            />

            {/* 4. Flagship Program Technical Elevation Cartouche */}
            <AboutFlagshipShowcase
                programBadge={aboutInfo.programBadge}
                programTitle={aboutInfo.programTitle}
                programDescription={aboutInfo.programDescription}
                programSpecs={aboutInfo.programSpecs}
                ctaPrimaryLink={aboutInfo.ctaPrimaryLink}
                ctaPrimaryText={aboutInfo.ctaPrimaryText}
                ctaSecondaryLink={aboutInfo.ctaSecondaryLink}
                ctaSecondaryText={aboutInfo.ctaSecondaryText}
                flagshipImage={aboutInfo.storyImageUrl || '/hero-residence-placeholder.webp'}
            />

            {/* 5. VIP Showroom Invitation & Reception Protocol */}
            <AboutShowroomInvitation />
        </div>
    );
}
