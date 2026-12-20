import React from 'react';
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OuedknissIcon, TikTokIcon } from '@/components/icons';
import type { SupportedLang } from '@/stores/language.store';

interface ContactTabProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
}

export const ContactTab: React.FC<ContactTabProps> = ({ settings, onFieldChange }) => {
    const { t } = useTranslation();

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <Phone className="w-4 h-4 text-secondary" />
                    {t('siteContent.contact.heading')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.contact.subtitle')}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.companyName')}
                    </label>
                    <input
                        type="text"
                        value={settings['Company.Name'] || ''}
                        onChange={e => onFieldChange('Company.Name', e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.primaryPhone')}
                    </label>
                    <input
                        type="text"
                        value={settings['Company.Phone'] || ''}
                        onChange={e => onFieldChange('Company.Phone', e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.secondaryPhone')}
                    </label>
                    <input
                        type="text"
                        value={settings['Company.SecondaryPhone'] || ''}
                        onChange={e => onFieldChange('Company.SecondaryPhone', e.target.value)}
                        placeholder="+1 (555) 000-0001"
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.email')}
                    </label>
                    <input
                        type="email"
                        value={settings['Company.Email'] || ''}
                        onChange={e => onFieldChange('Company.Email', e.target.value)}
                        placeholder="contact@example.com"
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.address')}
                    </label>
                    <input
                        type="text"
                        value={settings['Company.Address'] || ''}
                        onChange={e => onFieldChange('Company.Address', e.target.value)}
                        placeholder={t('siteContent.contact.addressPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.showroomAddress')}
                    </label>
                    <input
                        type="text"
                        value={settings['Company.ShowroomAddress'] || ''}
                        onChange={e => onFieldChange('Company.ShowroomAddress', e.target.value)}
                        placeholder={t('siteContent.contact.showroomPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.workingHours')}
                    </label>
                    <input
                        type="text"
                        value={settings['Company.WorkingHours'] || ''}
                        onChange={e => onFieldChange('Company.WorkingHours', e.target.value)}
                        placeholder={t('siteContent.contact.workingHoursPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.mapsUrl')}
                    </label>
                    <input
                        type="url"
                        value={settings['Company.MapsUrl'] || ''}
                        onChange={e => onFieldChange('Company.MapsUrl', e.target.value)}
                        placeholder="https://www.google.com/maps/..."
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.facebook')}
                    </label>
                    <input
                        type="url"
                        value={settings['Company.Facebook'] || ''}
                        onChange={e => onFieldChange('Company.Facebook', e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.instagram')}
                    </label>
                    <input
                        type="url"
                        value={settings['Company.Instagram'] || ''}
                        onChange={e => onFieldChange('Company.Instagram', e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.contact.linkedin')}
                    </label>
                    <input
                        type="url"
                        value={settings['Company.LinkedIn'] || ''}
                        onChange={e => onFieldChange('Company.LinkedIn', e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                            <TikTokIcon className="w-3.5 h-3.5" />
                            {t('siteContent.contact.tiktok')}
                        </span>
                        <span className="text-[10px] text-text-muted lowercase tracking-normal">tiktok.com</span>
                    </label>
                    <input
                        type="url"
                        value={settings['Company.TikTok'] || ''}
                        onChange={e => onFieldChange('Company.TikTok', e.target.value)}
                        placeholder="https://tiktok.com/@example"
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                            <OuedknissIcon className="w-4 h-4 object-contain inline-block" />
                            {t('siteContent.contact.storeUrl')}
                        </span>
                        <span className="text-[10px] text-amber-500 font-bold lowercase tracking-normal">store</span>
                    </label>
                    <input
                        type="url"
                        value={settings['Company.Ouedkniss'] || ''}
                        onChange={e => onFieldChange('Company.Ouedkniss', e.target.value)}
                        placeholder="https://store.example.com"
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                {/* Legal Notice Disclosures */}
                <div className="md:col-span-2 pt-4 mt-2 border-t border-border-subtle">
                    <h4 className="font-heading font-bold text-text-heading text-sm mb-3">
                        {t('siteContent.contact.legalHeading')}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.contact.legalForm')}
                            </label>
                            <input
                                type="text"
                                value={settings['Company.LegalForm'] || ''}
                                onChange={e => onFieldChange('Company.LegalForm', e.target.value)}
                                placeholder={t('siteContent.contact.legalFormPlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.contact.rc')}
                            </label>
                            <input
                                type="text"
                                value={settings['Company.RC'] || ''}
                                onChange={e => onFieldChange('Company.RC', e.target.value)}
                                placeholder="RC-000000-B00"
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary font-mono"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.contact.nif')}
                            </label>
                            <input
                                type="text"
                                value={settings['Company.NIF'] || ''}
                                onChange={e => onFieldChange('Company.NIF', e.target.value)}
                                placeholder="000000000000000"
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary font-mono"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                {t('siteContent.contact.regulator')}
                            </label>
                            <input
                                type="text"
                                value={settings['Company.LegalRegulator'] || ''}
                                onChange={e => onFieldChange('Company.LegalRegulator', e.target.value)}
                                placeholder={t('siteContent.contact.regulatorPlaceholder')}
                                className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
