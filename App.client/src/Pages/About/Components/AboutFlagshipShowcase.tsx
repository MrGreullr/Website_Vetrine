import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Compass, Box, Layers } from 'lucide-react';
import type { AboutProgramSpec } from '@/features/settings/siteSettings.service';

interface AboutFlagshipShowcaseProps {
    programBadge?: string;
    programTitle?: string;
    programDescription?: string;
    programSpecs?: AboutProgramSpec[];
    ctaPrimaryLink?: string;
    ctaPrimaryText?: string;
    ctaSecondaryLink?: string;
    ctaSecondaryText?: string;
    flagshipImage?: string;
}

export const AboutFlagshipShowcase: React.FC<AboutFlagshipShowcaseProps> = ({
    programBadge = "Flagship Reference Architecture",
    programTitle = "Enterprise Solution Monograph",
    programDescription = "Engineered as an authoritative reference, this solution showcases comprehensive Clean Architecture boundaries, zero domain coupling, dynamic theme controls, and hardened security governance.",
    programSpecs = [],
    ctaPrimaryLink = "/catalog",
    ctaPrimaryText = "Explore Catalog Solutions",
    flagshipImage = "/hero-residence-placeholder.webp"
}) => {
    const { t } = useTranslation();
    return (
        <section className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 mb-20">
            <div className="bg-surface-raised border border-border/50 rounded-3xl overflow-hidden shadow-xl">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    
                    {/* Left: Visual Elevation */}
                    <div className="lg:col-span-5 relative min-h-[320px] lg:min-h-full overflow-hidden bg-primary-hover group">
                        <img 
                            src={flagshipImage} 
                            alt={programTitle}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                            onError={(e) => { (e.target as HTMLImageElement).src = '/logo.svg'; }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                        <div className="absolute top-5 left-5">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181614]/80 backdrop-blur-md text-secondary border border-secondary/40 text-xs font-bold uppercase tracking-wider shadow-md">
                                <Compass className="w-3.5 h-3.5" />
                                {programBadge}
                            </span>
                        </div>
                        <div className="bottom-5 left-5 right-5 text-white absolute">
                            <p className="text-xs font-mono uppercase tracking-widest text-secondary mb-1">
                                {t('aboutPage.rigorTitle', 'High Architectural Rigor')}
                            </p>
                            <p className="text-sm font-serif font-light text-white/90">
                                {t('aboutPage.rigorDesc', 'Domain isolation, multi-provider storage adapters & strict authorization handlers')}
                            </p>
                        </div>
                    </div>

                    {/* Right: Technical Spec Cartouche */}
                    <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between space-y-8">
                        <div className="space-y-4">
                            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-secondary">
                                <Box className="w-3.5 h-3.5" />
                                <span>{t('aboutPage.monographTitle', 'Reference Monograph')}</span>
                            </div>

                            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-foreground">
                                {programTitle}
                            </h2>

                            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-light">
                                {programDescription}
                            </p>

                            {/* Architectural Cartouche Grid */}
                            {programSpecs.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-border/40">
                                    {programSpecs.map((spec, idx) => (
                                        <div key={idx} className="p-3 rounded-xl bg-surface border border-border/30">
                                            <p className="text-muted-foreground uppercase font-semibold text-[10px] tracking-wider font-mono">
                                                {spec.label}
                                            </p>
                                            <p className="font-bold text-foreground text-xs sm:text-sm mt-1">
                                                {spec.value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Monograph Actions */}
                        <div className="pt-6 border-t border-border/40 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2 text-xs text-secondary font-mono">
                                <Layers className="w-4 h-4 text-secondary" />
                                <span>{t('aboutPage.monographDesc', 'Comprehensive API documentation & OpenAPI specs available')}</span>
                            </div>

                            <Link
                                to={ctaPrimaryLink}
                                className="inline-flex items-center gap-2 py-3.5 px-6 rounded-xl bg-secondary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow"
                            >
                                <span>{ctaPrimaryText}</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
};
