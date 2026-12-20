import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, HelpCircle, ShieldCheck, Scale, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface FaqItem {
    question: string;
    answer: string;
    tag?: string;
}

interface FaqAccordionSectionProps {
    title?: string;
    subtitle?: string;
    badge?: string;
    items: FaqItem[];
    ctaText?: string;
    ctaLink?: string;
}

export const FaqAccordionSection: React.FC<FaqAccordionSectionProps> = ({
    title,
    subtitle,
    badge,
    items,
    ctaText,
    ctaLink = "/contact"
}) => {
    const { t } = useTranslation();
    const [openIdx, setOpenIdx] = useState<number | null>(0);
    const resolvedTitle = title || t('faqSection.title');
    const resolvedBadge = badge || t('faqSection.eyebrow');
    const resolvedCta = ctaText || t('common.contactUs', 'Contact our team');

    const toggle = (idx: number) => {
        setOpenIdx(prev => (prev === idx ? null : idx));
    };

    return (
        <section className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 py-16 md:py-24">
            <div className="bg-surface-raised border border-border/50 rounded-3xl p-8 sm:p-10 lg:p-14 shadow-lg relative overflow-hidden">
                {/* Subtle architectural dot-matrix texture */}
                <div 
                    className="absolute inset-0 opacity-[0.025] pointer-events-none"
                    style={{
                        backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
                        backgroundSize: '20px 20px'
                    }}
                />

                <div className="relative z-10 max-w-4xl mx-auto space-y-10">
                    {/* Header */}
                    <div className="text-center space-y-3">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary/10 border border-secondary/25 text-secondary text-xs font-semibold uppercase tracking-[0.2em] font-mono">
                            <HelpCircle className="w-3.5 h-3.5 text-secondary" />
                            <span>{resolvedBadge}</span>
                        </div>

                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-text-heading leading-tight">
                            {resolvedTitle}
                        </h2>

                        {subtitle && (
                            <p className="text-sm sm:text-base text-text-caption font-light leading-relaxed max-w-2xl mx-auto">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {/* Accordion List */}
                    <div className="space-y-3.5 divide-y divide-border/20">
                        {items.map((item, idx) => {
                            const isOpen = openIdx === idx;

                            return (
                                <div 
                                    key={idx} 
                                    className={`pt-3.5 first:pt-0 transition-all rounded-2xl ${
                                        isOpen ? 'bg-surface-floating/70 border border-secondary/30 p-5' : 'p-2'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => toggle(idx)}
                                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                                        aria-expanded={isOpen}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="w-6 h-6 rounded-full bg-secondary/15 text-secondary text-xs font-bold font-mono flex items-center justify-center shrink-0">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <span className="font-serif font-bold text-base sm:text-lg text-text-heading group-hover:text-secondary transition-colors">
                                                {item.question}
                                            </span>
                                        </div>

                                        <div className={`p-1.5 rounded-lg border border-border/40 text-text-caption group-hover:text-secondary transition-transform duration-300 ${
                                            isOpen ? 'rotate-180 bg-secondary/10 text-secondary border-secondary/40' : ''
                                        }`}>
                                            <ChevronDown className="w-4 h-4" />
                                        </div>
                                    </button>

                                    {isOpen && (
                                        <div className="mt-3.5 pl-9 pr-4 text-xs sm:text-sm text-text-body font-light leading-relaxed animate-fade-in space-y-2">
                                            <p>{item.answer}</p>
                                            {item.tag && (
                                                <div className="pt-2 flex items-center gap-2 text-[11px] font-mono text-secondary font-semibold">
                                                    <ShieldCheck className="w-3.5 h-3.5" />
                                                    <span>{item.tag}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Bottom Showroom Direct Link */}
                    <div className="pt-6 border-t border-border/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                        <div className="flex items-center gap-2 text-text-caption font-mono">
                            <Scale className="w-4 h-4 text-secondary" />
                            <span>{t('faqSection.eyebrow')}</span>
                        </div>

                        <Link
                            to={ctaLink}
                            className="inline-flex items-center gap-2 font-bold uppercase tracking-wider text-secondary hover:brightness-125 transition-all font-mono"
                        >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{resolvedCta} →</span>
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
};
