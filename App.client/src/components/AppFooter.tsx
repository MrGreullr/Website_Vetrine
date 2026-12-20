import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Phone, Mail, ShieldCheck, Calendar } from 'lucide-react';
import { OuedknissIcon, TikTokIcon, LinkedInIcon } from '@/components/icons';
import { useDialogStore } from '@/stores/dialog.store';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { useTheme } from '@/features/theme/ThemeProvider';
import { useLanguageStore } from '@/stores/language.store';

export const AppFooter: React.FC = () => {
    const { t } = useTranslation();
    const { companyInfo } = useSiteSettings();
    const { resolvedMode } = useTheme();
    const language = useLanguageStore((s) => s.language);
    const logoSrc = companyInfo.resolveLogoUrl(language, resolvedMode);

    return (
        <footer className="w-full bg-surface-raised text-foreground py-12 pb-20 sm:pb-12 px-6 md:px-12 md:pe-20 border-t border-border relative overflow-hidden font-sans">
            <div className="container mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 lg:gap-12">

                {/* Brand & Guarantee Column */}
                <div className="flex-1 max-w-sm flex flex-col gap-4">
                    <div>
                        <img 
                            src={logoSrc}
                            alt={companyInfo.name || 'Enterprise Platform'}
                            width={144}
                            height={42}
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.fallbackApplied) {
                                    img.dataset.fallbackApplied = '1';
                                    img.src = resolvedMode === 'light' ? '/logo-light.svg' : '/logo.svg';
                                }
                            }}
                            className="w-32 md:w-36 h-auto object-contain mb-3" 
                        />
                        <p className="text-text-caption text-xs leading-relaxed">
                            {t('footer.brandDescription', 'Enterprise application boilerplate built with .NET 9 Clean Architecture and React 19.')}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-primary font-semibold tracking-wide">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                        <span>
                            {t('footer.legalGuarantee', 'Enterprise Ready • Clean Architecture & React 19')}
                        </span>
                    </div>

                    {/* Social Media Bubbles */}
                    <div className="flex items-center gap-2.5 pt-1">
                        <a 
                            href={companyInfo.whatsAppHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp"
                            title="Discuter sur WhatsApp"
                            className="w-8 h-8 rounded-full bg-muted hover:bg-emerald-500/20 text-foreground/80 hover:text-emerald-500 border border-border hover:border-emerald-500/40 flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-sm"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                            </svg>
                        </a>
                        <a 
                            href={companyInfo.facebook}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Facebook"
                            title="Facebook"
                            className="w-8 h-8 rounded-full bg-muted hover:bg-sky-500/20 text-foreground/80 hover:text-sky-500 border border-border hover:border-sky-500/40 flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-sm"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                            </svg>
                        </a>
                        <a 
                            href={companyInfo.instagram}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Instagram"
                            title="Instagram"
                            className="w-8 h-8 rounded-full bg-muted hover:bg-pink-500/20 text-foreground/80 hover:text-pink-500 border border-border hover:border-pink-500/40 flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-sm"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                            </svg>
                        </a>
                        {companyInfo.linkedin && (
                            <a 
                                href={companyInfo.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="LinkedIn"
                                title="LinkedIn"
                                className="w-8 h-8 rounded-full bg-muted hover:bg-[#0A66C2]/20 text-foreground/80 hover:text-[#0A66C2] border border-border hover:border-[#0A66C2]/40 flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-sm"
                            >
                                <LinkedInIcon className="w-4 h-4" />
                            </a>
                        )}
                        {companyInfo.tiktok && (
                            <a 
                                href={companyInfo.tiktok}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="TikTok"
                                title="TikTok"
                                className="w-8 h-8 rounded-full bg-muted hover:bg-primary/20 text-foreground/80 hover:text-primary border border-border hover:border-primary/40 flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-sm"
                            >
                                <TikTokIcon className="w-4 h-4" />
                            </a>
                        )}
                        {companyInfo.ouedkniss && (
                            <a 
                                href={companyInfo.ouedkniss}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Store"
                                title="Store"
                                className="w-8 h-8 rounded-full bg-muted hover:bg-primary/20 text-foreground/80 hover:text-primary border border-border hover:border-primary/40 flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-sm p-1.5"
                            >
                                <OuedknissIcon className="w-4 h-4 object-contain" />
                            </a>
                        )}
                    </div>
                </div>

                {/* Quick Navigation Links */}
                <div className="flex flex-col gap-6 min-w-[140px]">
                    <h4 className="text-primary text-xs uppercase tracking-[0.15em] font-bold">
                        {t('footer.navigation', 'Navigation')}
                    </h4>

                    <ul className="flex flex-col gap-6 text-xs text-text-caption">
                        <li>
                            <Link to="/catalog" className="hover:text-primary transition-colors">
                                {t('footer.catalog', 'Catalog & Solutions')}
                            </Link>
                        </li>

                        <li>
                            <Link to="/about" className="hover:text-primary transition-colors">
                                {t('footer.about', 'À Propos & Vision')}
                            </Link>
                        </li>

                        <li>
                            <Link to="/actualites" className="hover:text-primary transition-colors">
                                {t('footer.news', 'Actualités & Communiqués')}
                            </Link>
                        </li>

                        <li>
                            <Link to="/contact" className="hover:text-primary transition-colors">
                                {t('footer.contact', 'Contact & Siège')}
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* Direct Showroom Contact */}
                <div className="flex flex-col gap-6 min-w-[200px]">
                    <h4 className="text-primary text-xs uppercase tracking-[0.15em] font-bold">
                        {t('footer.showroom', 'Contact Direct')}
                    </h4>

                    <ul className="flex flex-col gap-6 text-xs text-text-caption">
                        <li>
                            <a 
                                href={companyInfo.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-start gap-2 hover:text-primary transition-colors group"
                            >
                                <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                                <span>
                                    {companyInfo.showroomAddress || companyInfo.address}
                                </span>
                            </a>
                        </li>

                        <li>
                            <a 
                                href={companyInfo.phoneHref} 
                                className="flex items-center gap-2 hover:text-primary transition-colors"
                            >
                                <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                                <span>{companyInfo.phone}</span>
                            </a>
                        </li>

                        <li>
                            <a 
                                href={`mailto:${companyInfo.email}`} 
                                className="flex items-center gap-2 hover:text-primary transition-colors"
                            >
                                <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                                <span>{companyInfo.email}</span>
                            </a>
                        </li>
                    </ul>
                </div>

                {/* Private Appointment Form */}
                <div className="flex flex-col gap-6 min-w-[240px] max-w-xs">
                    <h4 className="text-primary text-xs uppercase tracking-[0.15em] font-bold">
                        {t('footer.inquiries', 'Rendez-vous Privé')}
                    </h4>

                    <div className="flex flex-col gap-2.5">
                        <p className="text-[11px] text-text-caption leading-normal">
                            {t('footer.inquiriesDesc', 'Contactez notre équipe pour une présentation personnalisée de nos solutions et disponibilités.')}
                        </p>

                        <button 
                            type="button"
                            onClick={() => useDialogStore.getState().openContact('Siège')}
                            className="mt-1 flex items-center justify-center gap-2 py-2 px-3 bg-primary/10 border border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-semibold uppercase tracking-wider rounded-sm transition-all cursor-pointer"
                        >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{t('footer.bookAppointment', 'Prendre Rendez-vous')}</span>
                        </button>
                    </div>
                </div>

            </div>

            {/* Discreet Sub-Footer Bottom Bar */}
            <div className="container mx-auto mt-12 pt-6 pb-3 sm:pr-20 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-text-caption">
                <div>
                    &copy; {new Date().getFullYear()} {t('footer.copyright', 'ENTERPRISE PLATFORM. ALL RIGHTS RESERVED.')}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-text-caption">
                    <Link to="/mentions-legales" className="hover:text-primary transition-colors">
                        {t('footer.legalNotice', 'Legal Notice')}
                    </Link>
                    <span aria-hidden="true">•</span>
                    <Link to="/politique-de-confidentialite" className="hover:text-primary transition-colors">
                        {t('footer.privacyPolicy', 'Privacy Policy')}
                    </Link>
                </div>
            </div>
        </footer>
    );
};
