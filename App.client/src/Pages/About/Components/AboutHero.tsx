import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Cpu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getResponsiveMediaUrl, getResponsiveSrcSet } from '@/utils/mediaUrl';

interface AboutHeroProps {
    heroBadge?: string;
    heroTitle?: string;
    heroSubtitle?: string;
    bgImage?: string;
}

export const AboutHero: React.FC<AboutHeroProps> = ({
    heroTitle = "Engineering Next-Generation Digital Experiences",
    heroSubtitle = "A modern showcase and enterprise-grade foundation engineered with clean architecture, strict operational reliability, and modular extensibility.",
    bgImage = "/About_Section.webp"
}) => {
    const { t } = useTranslation();

    return (
        <section className="relative pt-28 pb-16 md:pt-36 md:pb-20 bg-zinc-950 text-white overflow-hidden border-b border-white/10">
            <img
                src={getResponsiveMediaUrl(bgImage, 1080)}
                srcSet={getResponsiveSrcSet(bgImage)}
                sizes="(max-width: 640px) 720px, 100vw"
                alt="Enterprise Platform Architecture & Vision"
                width={1600}
                height={900}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-35 transition-transform duration-1000 scale-[1.01]"
            />

            <div className="absolute inset-0 bg-black/45 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/95 via-zinc-950/60 to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/45 to-transparent pointer-events-none" />

            <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 relative z-10 flex flex-col">
                <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/70 font-medium mb-5"
                >
                    <Link to="/" className="hover:text-secondary transition-colors">
                        {t('nav.home', 'Home')}
                    </Link>
                    <span className="text-white/30" aria-hidden>&gt;</span>
                    <span className="text-secondary font-semibold">
                        {t('nav.about', 'About & Architecture')}
                    </span>
                </nav>

                <div className="max-w-4xl space-y-5">
                    <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.08] text-white tracking-tight">
                        {heroTitle}
                    </h1>

                    <p className="text-white/85 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-2xl">
                        {heroSubtitle}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-white/70 font-mono tracking-wider uppercase">
                        <span className="flex items-center gap-1.5 text-secondary">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {t('aboutPage.standardsPill', 'Clean Architecture & RBAC')}
                        </span>
                        <span className="text-white/20">•</span>
                        <span className="flex items-center gap-1.5">
                            <Cpu className="w-3.5 h-3.5 text-secondary" />
                            {t('aboutPage.backendLabel', 'Multi-Provider Storage & Outbox')}
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
};
