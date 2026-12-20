import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Compass, Quote, Award } from 'lucide-react';
import type { AboutQuote } from '@/features/settings/siteSettings.service';

interface AboutManifestoProps {
    storyBadge?: string;
    storyTitle?: string;
    storyDescription?: string;
    storyImageUrl?: string;
    legalBadge?: string;
    philosophy?: string;
    architectLabel?: string;
    architect?: string;
    quotes?: AboutQuote[];
}

export const AboutManifesto: React.FC<AboutManifestoProps> = ({
    storyBadge = "Our Philosophy",
    storyTitle = "Engineering durable, high-integrity enterprise platforms.",
    storyDescription = "Rooted in software craft, our platform unifies developer velocity with enterprise-grade operational guarantees. We treat software architecture with the same rigor and permanence as physical engineering.",
    storyImageUrl = "/hero-residence-placeholder.webp",
    legalBadge = "Enterprise Compliance & Data Integrity",
    philosophy = "Every component is engineered with strict adherence to architectural separation, comprehensive automated testing, and secure data handling standards.",
    architectLabel = "Lead Architecture Team",
    architect = "Core Engineering & Advisory Board",
    quotes
}) => {
    const { t } = useTranslation();
    const primaryQuote = quotes && quotes.length > 0 ? quotes[0] : null;

    return (
        <section className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 py-16 md:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                
                {/* Left Column: Manifesto */}
                <div className="lg:col-span-6 space-y-8">
                    <div className="space-y-3">
                        <span className="text-xs uppercase font-bold tracking-[0.25em] text-secondary">
                            {storyBadge}
                        </span>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-foreground leading-[1.12]">
                            {storyTitle}
                        </h2>
                    </div>

                    <div className="relative">
                        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed font-light first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:text-secondary first-letter:float-left first-letter:mr-3.5 first-letter:leading-none">
                            {storyDescription}
                        </p>
                    </div>

                    {primaryQuote && (
                        <div className="p-6 rounded-2xl bg-surface-raised border-l-4 border-l-secondary border border-border/40 shadow-sm relative overflow-hidden">
                            <Quote className="w-8 h-8 text-secondary/20 absolute -top-1 right-4 rotate-180" />
                            <p className="italic text-foreground font-serif text-base sm:text-lg leading-relaxed relative z-10">
                                « {primaryQuote.text} »
                            </p>
                            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                                <span className="font-bold text-secondary uppercase tracking-wider">{primaryQuote.author || t('aboutPage.teamLabel', 'Architecture & Engineering Team')}</span>
                                {primaryQuote.title && <span className="font-medium text-foreground">{primaryQuote.title}</span>}
                            </div>
                        </div>
                    )}

                    {/* Compliance Cartouche */}
                    <div className="p-6 sm:p-7 rounded-2xl bg-[#181614] text-white border border-secondary/40 shadow-xl space-y-3 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/5 rounded-full blur-2xl pointer-events-none" />
                        
                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                            <div className="flex items-center gap-2 text-secondary font-bold text-xs uppercase tracking-wider">
                                <ShieldCheck className="w-4 h-4 text-secondary" />
                                <span>{legalBadge}</span>
                            </div>
                            <span className="text-[10px] font-mono tracking-widest text-white/50 uppercase px-2 py-0.5 rounded bg-white/5 border border-white/10">
                                {t('aboutPage.verified', 'Verified')}
                            </span>
                        </div>

                        <p className="text-xs sm:text-sm text-white/80 leading-relaxed font-light">
                            {philosophy}
                        </p>

                        <div className="pt-2 flex flex-wrap items-center gap-4 text-[11px] text-secondary font-mono">
                            <span className="flex items-center gap-1">
                                <Award className="w-3.5 h-3.5" /> {t('aboutPage.isoBadge', 'ISO 27001 Ready')}
                            </span>
                            <span className="text-white/20">•</span>
                            <span>{t('aboutPage.outboxBadge', 'Transactional Outbox')}</span>
                            <span className="text-white/20">•</span>
                            <span>{t('aboutPage.zeroCouplingBadge', 'Zero Domain Coupling')}</span>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-6 space-y-6">
                    <div className="relative">
                        <div className="rounded-2xl overflow-hidden shadow-2xl border border-border/40 aspect-[4/3] group bg-muted relative">
                            <img 
                                src={storyImageUrl} 
                                alt={storyTitle}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                                onError={(e) => { (e.target as HTMLImageElement).src = '/logo.svg'; }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white/90 text-xs font-mono">
                                <span className="bg-black/50 backdrop-blur-md px-3 py-1 rounded-md border border-white/20">
                                    {t('aboutPage.globalInfra', 'Global Region Infrastructure')}
                                </span>
                                <span className="text-secondary font-semibold">
                                    {t('aboutPage.productionGrade', 'Production Grade')}
                                </span>
                            </div>
                        </div>

                        <div className="mt-4 bg-surface-raised border border-secondary/35 rounded-2xl p-4 sm:p-5 shadow-lg flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="p-3 rounded-xl bg-secondary/15 text-secondary shrink-0 border border-secondary/30">
                                    <Compass className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                                        {architectLabel}
                                    </p>
                                    <p className="text-sm sm:text-base font-serif font-bold text-foreground mt-0.5">
                                        {architect}
                                    </p>
                                    <p className="text-xs text-muted-foreground font-light mt-0.5">
                                        {t('aboutPage.cleanArchDesc', 'Clean Architecture, modular service boundaries & automated CI/CD')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </section>
    );
};
