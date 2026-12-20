import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Clock } from 'lucide-react';
import { company } from '@/constants/content';

export const AboutShowroomInvitation: React.FC = () => {
    const { t } = useTranslation();
    return (
        <section className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 mb-24">
            <div className="bg-[#181614] border border-secondary/40 rounded-3xl p-8 sm:p-10 lg:p-14 text-white relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl pointer-events-none" />
                
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                    
                    {/* Left: Narrative */}
                    <div className="lg:col-span-7 space-y-6">
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-white tracking-tight leading-tight">
                            {t('aboutPage.consultTitle', 'Consult with our solution architects & specialists')}
                        </h2>

                        <p className="text-white/80 text-sm sm:text-base font-light leading-relaxed max-w-xl">
                            {t('aboutPage.consultDesc', 'Schedule an advisory briefing to evaluate architecture blueprints, review customizable UI themes, and explore turnkey deployment options tailored to your operations.')}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono text-white/90">
                            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                                <span className="text-secondary font-bold block mb-1">{t('aboutPage.step1Title', '01. Discovery')}</span>
                                <span className="text-[11px] text-white/70">{t('aboutPage.step1', 'Requirement scoping')}</span>
                            </div>
                            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                                <span className="text-secondary font-bold block mb-1">{t('aboutPage.step2Title', '02. Blueprint Review')}</span>
                                <span className="text-[11px] text-white/70">{t('aboutPage.step2', 'Architecture alignment')}</span>
                            </div>
                            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                                <span className="text-secondary font-bold block mb-1">{t('aboutPage.step3Title', '03. Deployment')}</span>
                                <span className="text-[11px] text-white/70">{t('aboutPage.step3', 'Production onboarding')}</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Coordinates & Booking */}
                    <div className="lg:col-span-5 flex flex-col gap-5 justify-center">
                        <div className="p-6 rounded-2xl bg-white/5 border border-white/15 backdrop-blur-md space-y-4">
                            <div className="flex items-start gap-3">
                                <MapPin className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs uppercase font-mono font-bold text-secondary tracking-wider">{t('aboutPage.hqTitle', 'Headquarters & Labs')}</p>
                                    <p className="text-sm font-medium text-white/95 mt-0.5">
                                        {company.address || t('aboutPage.hqAddress', 'Global Tech Center')}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-white/75 font-mono">
                                <Clock className="w-4 h-4 text-secondary shrink-0" />
                                <span>{company.workingHours || t('aboutPage.hqHours', 'Monday – Friday : 09:00 – 18:00')}</span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <Link
                                to="/contact"
                                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-secondary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow"
                            >
                                <Calendar className="w-4 h-4" />
                                <span>{t('aboutPage.scheduleBtn', 'Schedule Consultation')}</span>
                            </Link>

                            <Link
                                to="/catalog"
                                className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-semibold uppercase tracking-wider transition-all"
                            >
                                <span>{t('aboutPage.viewCatalogBtn', 'View Catalog')}</span>
                            </Link>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
};
