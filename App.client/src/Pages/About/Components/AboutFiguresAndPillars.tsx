import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { AboutPillar } from '@/features/settings/siteSettings.service';

interface AboutFiguresAndPillarsProps {
    statsYears?: string;
    stat1Label?: string;
    statsProjects?: string;
    stat2Label?: string;
    statsWilayas?: string;
    stat3Label?: string;
    statsQuality?: string;
    stat4Label?: string;
    pillarsBadge?: string;
    pillarsTitle?: string;
    pillars?: AboutPillar[];
}

export const AboutFiguresAndPillars: React.FC<AboutFiguresAndPillarsProps> = ({
    statsYears = "10+",
    stat1Label = "Years Engineering Excellence",
    statsProjects = "25+",
    stat2Label = "Production Deployments",
    statsWilayas = "100%",
    stat3Label = "Architecture Integrity",
    statsQuality = "99.9%",
    stat4Label = "Uptime SLA Guarantee",
    pillarsBadge = "Core Competencies",
    pillarsTitle = "Enterprise Architectural Principles",
    pillars = []
}) => {
    return (
        <section className="space-y-16 md:space-y-24 mb-20">
            {/* 1. Key Figures Bar */}
            <div className="bg-surface-raised/70 border-y border-border/40 py-12 relative overflow-hidden">
                <div 
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                        backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
                        backgroundSize: '16px 16px'
                    }}
                />

                <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 relative z-10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-border/30">
                        <div className="pt-4 md:pt-0">
                            <p className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-secondary mb-1.5 drop-shadow-sm">
                                {statsYears}
                            </p>
                            <p className="text-xs uppercase font-semibold text-muted-foreground tracking-wider font-mono">
                                {stat1Label}
                            </p>
                        </div>

                        <div className="pt-4 md:pt-0 md:pl-6">
                            <p className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-secondary mb-1.5 drop-shadow-sm">
                                {statsProjects}
                            </p>
                            <p className="text-xs uppercase font-semibold text-muted-foreground tracking-wider font-mono">
                                {stat2Label}
                            </p>
                        </div>

                        <div className="pt-4 md:pt-0 md:pl-6">
                            <p className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-secondary mb-1.5 drop-shadow-sm">
                                {statsWilayas}
                            </p>
                            <p className="text-xs uppercase font-semibold text-muted-foreground tracking-wider font-mono">
                                {stat3Label}
                            </p>
                        </div>

                        <div className="pt-4 md:pt-0 md:pl-6">
                            <p className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-secondary mb-1.5 drop-shadow-sm">
                                {statsQuality}
                            </p>
                            <p className="text-xs uppercase font-semibold text-muted-foreground tracking-wider font-mono">
                                {stat4Label}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Technical Commitment Tablets */}
            <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 space-y-12">
                <div className="text-center max-w-3xl mx-auto space-y-3">
                    <span className="text-xs uppercase font-mono tracking-widest text-secondary font-bold">
                        {pillarsBadge}
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
                        {pillarsTitle}
                    </h2>
                </div>

                {pillars && pillars.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {pillars.map((pillar, idx) => (
                            <div key={idx} className="p-6 rounded-2xl bg-surface border border-border/40 hover:border-secondary/50 transition-all shadow-sm space-y-3">
                                <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center font-bold">
                                    <CheckCircle2 className="w-5 h-5" />
                                </div>
                                <h4 className="font-bold text-base text-foreground">{pillar.title}</h4>
                                <p className="text-xs text-muted-foreground font-light leading-relaxed">{pillar.description}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};
