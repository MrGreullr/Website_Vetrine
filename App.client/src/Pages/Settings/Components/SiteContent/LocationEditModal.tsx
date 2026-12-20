import React from 'react';
import { useTranslation } from 'react-i18next';
import type { LocationItem } from '@/features/settings/siteSettings.service';
import { useLanguageStore, type SupportedLang } from '@/stores/language.store';
import { ActiveLanguageTabs, resolveActiveEditLang } from '@/components/common/LocalizedField';
import { readItemFieldForLang, writeItemFieldForLang } from '@/features/settings/settingsLocalization';

interface LocationEditModalProps {
    isOpen: boolean;
    location: LocationItem | null;
    isEditing: boolean;
    initialLang?: SupportedLang;
    onClose: () => void;
    onSave: (location: LocationItem) => void;
}

export const LocationEditModal: React.FC<LocationEditModalProps> = ({
    isOpen,
    location,
    isEditing,
    initialLang = 'en',
    onClose,
    onSave
}) => {
    const { t } = useTranslation();
    const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);
    const [editLang, setEditLang] = React.useState<SupportedLang>(initialLang);
    const [prevLocation, setPrevLocation] = React.useState<LocationItem | null>(null);
    const [formData, setFormData] = React.useState<LocationItem>(() => location || {
        city: '',
        description: '',
        highlight: ''
    });

    if (location !== prevLocation) {
        setPrevLocation(location);
        setEditLang(resolveActiveEditLang(initialLang, enabledLanguages));
        if (location) {
            setFormData(location);
        }
    }

    if (!isOpen || !location) return null;

    const activeLang = resolveActiveEditLang(editLang, enabledLanguages);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const hasAnyCity = Boolean(
            formData.city?.trim() ||
            enabledLanguages.some((l) => readItemFieldForLang(formData, 'city', l).trim())
        );
        if (!hasAnyCity) return;
        onSave(formData);
    };

    const setLocalized = (field: 'city' | 'highlight' | 'description', value: string) => {
        setFormData(prev => writeItemFieldForLang(prev, field, activeLang, value));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-card border border-border-subtle rounded-2xl w-full max-w-lg p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-subtle">
                    <h3 className="font-heading font-bold text-lg text-text-heading">
                        {isEditing ? t('siteContent.locations.modalEditTitle') : t('siteContent.locations.modalAddTitle')}
                    </h3>
                    <ActiveLanguageTabs
                        activeLang={activeLang}
                        onChange={setEditLang}
                        compact
                        hasValueForLang={(code) => Boolean(readItemFieldForLang(formData, 'city', code).trim())}
                    />
                </div>

                <form onSubmit={handleSubmit} dir={activeLang === 'ar' ? 'rtl' : 'ltr'} className="space-y-3">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption mb-1">
                            {t('siteContent.locations.modalCityLabel')} ({activeLang.toUpperCase()})
                        </label>
                        <input
                            type="text"
                            value={readItemFieldForLang(formData, 'city', activeLang)}
                            onChange={e => setLocalized('city', e.target.value)}
                            placeholder={t('siteContent.locations.modalCityPlaceholder')}
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption mb-1">
                            {t('siteContent.locations.modalHighlightLabel')} ({activeLang.toUpperCase()})
                        </label>
                        <input
                            type="text"
                            value={readItemFieldForLang(formData, 'highlight', activeLang)}
                            onChange={e => setLocalized('highlight', e.target.value)}
                            placeholder={t('siteContent.locations.modalHighlightPlaceholder')}
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption mb-1">
                            {t('siteContent.locations.modalDescLabel')} ({activeLang.toUpperCase()})
                        </label>
                        <textarea
                            rows={4}
                            value={readItemFieldForLang(formData, 'description', activeLang)}
                            onChange={e => setLocalized('description', e.target.value)}
                            placeholder={t('siteContent.locations.modalDescPlaceholder')}
                            className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-subtle">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs font-semibold text-text-caption hover:text-text-heading cursor-pointer"
                        >
                            {t('siteContent.cancel')}
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 text-xs font-bold text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg shadow-glow cursor-pointer"
                        >
                            {isEditing ? t('siteContent.locations.saveBtn') : t('siteContent.locations.addBtn')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
