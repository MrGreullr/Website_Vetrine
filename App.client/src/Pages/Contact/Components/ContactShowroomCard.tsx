import React from 'react';
import { Phone, Mail, MapPin, Clock, Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { useSiteSettings } from '@/features/settings/useSiteSettings';

interface ContactShowroomCardProps {
    companyInfo: ReturnType<typeof useSiteSettings>['companyInfo'];
}

export const ContactShowroomCard: React.FC<ContactShowroomCardProps> = ({ companyInfo }) => {
    const { t } = useTranslation();

    return (
        <div className="space-y-6">
            <div className="bg-[#181614] text-white rounded-3xl p-6 sm:p-8 border border-secondary/40 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-48 h-48 bg-secondary/10 rounded-full blur-3xl pointer-events-none" />
                
                <div className="flex items-center justify-between mb-5 border-b border-white/10 pb-4">
                    <span className="text-xs uppercase font-mono tracking-[0.2em] text-secondary font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-secondary shadow-glow animate-pulse" />
                        {t('contactPage.officesEyebrow', 'Offices & Operations')}
                    </span>
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold font-mono uppercase bg-secondary/20 text-secondary border border-secondary/35">
                        {t('contactPage.advisoryBadge', 'Direct Advisory')}
                    </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-serif font-bold mb-5 tracking-tight text-white">
                    {t('contactPage.headquartersTitle', 'Corporate Headquarters')}
                </h3>

                <div className="space-y-4 text-xs md:text-sm text-white/85">
                    {/* Office Address */}
                    <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                        <div>
                            <p className="font-semibold text-white font-mono text-xs uppercase tracking-wider">{t('contactPage.primaryLocationLabel', 'Primary Location :')}</p>
                            <p className="mt-0.5">{companyInfo.showroomAddress || companyInfo.address || '100 Innovation Boulevard, Suite 500, Tech District'}</p>
                        </div>
                    </div>

                    {/* Phone Numbers */}
                    <div className="flex items-center gap-3 pt-1">
                        <Phone className="w-4 h-4 text-secondary shrink-0" />
                        <div>
                            <a href={companyInfo.phoneHref || 'tel:+15550000000'} className="hover:text-secondary font-semibold transition-colors font-mono">
                                {companyInfo.phone || '+1 (555) 000-0000'}
                            </a>
                            {companyInfo.secondaryPhone && (
                                <span className="text-white/60 text-xs ml-2 font-mono">/ {companyInfo.secondaryPhone}</span>
                            )}
                        </div>
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-secondary shrink-0" />
                        <a href={`mailto:${companyInfo.email || 'contact@example.com'}`} className="hover:text-secondary transition-colors font-mono">
                            {companyInfo.email || 'contact@example.com'}
                        </a>
                    </div>

                    {/* Working Hours */}
                    <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4 text-secondary shrink-0" />
                        <span className="font-mono text-xs text-white/80">{companyInfo.workingHours || 'Monday – Friday : 09:00 – 18:00 (UTC)'}</span>
                    </div>
                </div>

                <div className="mt-7 pt-5 border-t border-white/10 flex flex-col sm:flex-row gap-3">
                    <a
                        href={companyInfo.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(companyInfo.address || 'Technology Park')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-secondary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow"
                    >
                        <Navigation className="w-4 h-4" />
                        <span>{t('contactPage.interactiveMap', 'Interactive Map')}</span>
                    </a>
                </div>
            </div>
        </div>
    );
};
