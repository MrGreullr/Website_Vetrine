import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Cpu } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const ContactHero: React.FC = () => {
    const { t } = useTranslation();

    return (
        <section className="relative pt-28 pb-14 md:pt-36 md:pb-16 bg-zinc-950 text-white overflow-hidden border-b border-white/10">
            <img
                src="/Living_dining room.webp"
                alt="Enterprise Platform Contact & Support"
                width={720}
                height={720}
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
                        {t('nav.contact', 'Contact & Advisory')}
                    </span>
                </nav>

                <div className="max-w-4xl space-y-4">
                    <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.08] text-white tracking-tight">
                        {t('contactPage.heroTitlePart1', 'Connect with our')}{' '}
                        <span className="italic text-secondary font-normal">{t('contactPage.heroTitleAccent', 'Team')}</span>
                    </h1>

                    <p className="text-white/85 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-2xl">
                        {t('contactPage.heroSubtitle', 'Explore custom platform architectures, evaluate integration patterns, or request commercial licenses and technical advisory sessions.')}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/70 font-mono tracking-wider uppercase">
                        <span className="flex items-center gap-1.5 text-secondary">
                            <MapPin className="w-3.5 h-3.5" />
                            {t('contactPage.pillHq', 'Global Headquarters')}
                        </span>
                        <span className="text-white/20">•</span>
                        <span className="flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                            {t('contactPage.pillSla', 'Dedicated Enterprise SLAs')}
                        </span>
                        <span className="text-white/20">•</span>
                        <span className="flex items-center gap-1.5">
                            <Cpu className="w-3.5 h-3.5 text-secondary" />
                            {t('contactPage.pillArchitect', 'Direct Architect Support')}
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
};
