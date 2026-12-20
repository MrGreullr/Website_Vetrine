import React, { useState } from 'react';
import { MapPin, Plus, Edit2, Trash2, Image as ImageIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LocationItem } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { resolveItemTranslation } from '@/features/settings/settingsLocalization';
import { LocationEditModal } from './LocationEditModal';

interface LocationsTabProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
    locations: LocationItem[];
    setLocations: React.Dispatch<React.SetStateAction<LocationItem[]>>;
    onOpenMediaPicker: (target: 'locations') => void;
}

export const LocationsTab: React.FC<LocationsTabProps> = ({
    settings,
    onFieldChange,
    editLang = 'en',
    locations,
    setLocations,
    onOpenMediaPicker
}) => {
    const { t } = useTranslation();
    const [editingLocation, setEditingLocation] = useState<LocationItem | null>(null);
    const [editingLocationIndex, setEditingLocationIndex] = useState<number | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleSaveLocation = (savedLoc: LocationItem) => {
        const hasAnyCity = Boolean(
            savedLoc.city?.trim() ||
            savedLoc.translations?.en?.city?.trim() ||
            savedLoc.translations?.ar?.city?.trim() ||
            savedLoc.translations?.fr?.city?.trim()
        );
        if (!hasAnyCity) return;
        const normalizedLoc: LocationItem = {
            ...savedLoc,
            city: savedLoc.city?.trim() || savedLoc.translations?.en?.city?.trim() || savedLoc.translations?.fr?.city?.trim() || savedLoc.translations?.ar?.city?.trim() || '',
        };
        if (editingLocationIndex !== null && editingLocationIndex >= 0) {
            setLocations(prev => prev.map((loc, idx) => idx === editingLocationIndex ? normalizedLoc : loc));
        } else {
            setLocations(prev => [...prev, normalizedLoc]);
        }
        setIsModalOpen(false);
        setEditingLocation(null);
        setEditingLocationIndex(null);
    };

    const handleDeleteLocation = (index: number) => {
        if (window.confirm(t('siteContent.locations.deleteConfirm'))) {
            setLocations(prev => prev.filter((_, idx) => idx !== index));
        }
    };

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-4 sm:p-6 space-y-6 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-secondary" />
                    {t('siteContent.locations.heading')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.locations.subtitle')}
                </p>
            </div>

            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.locations.eyebrowLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Locations.Subtitle'] || ''}
                            onChange={e => onFieldChange('Locations.Subtitle', e.target.value)}
                            placeholder={t('siteContent.locations.eyebrowPlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.locations.titleLabel')}
                        </label>
                        <input
                            type="text"
                            value={settings['Locations.Title'] || ''}
                            onChange={e => onFieldChange('Locations.Title', e.target.value)}
                            placeholder={t('siteContent.locations.titlePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.locations.descLabel')}
                    </label>
                    <textarea
                        rows={3}
                        value={settings['Locations.Description'] || ''}
                        onChange={e => onFieldChange('Locations.Description', e.target.value)}
                        placeholder={t('siteContent.locations.descPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary transition-colors"
                    />
                </div>

                {/* Image Notre Présence */}
                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.locations.imageLabel')}
                    </label>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-background border border-border-subtle">
                        <div className="w-28 h-20 rounded-lg overflow-hidden border border-border-subtle bg-surface shrink-0">
                            <img
                                src={settings['Locations.ImageUrl'] || '/location.webp'}
                                alt={t('siteContent.locations.imageLabel')}
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).src = '/location.webp'; }}
                            />
                        </div>
                        <div className="flex-1 space-y-2 w-full">
                            <input
                                type="text"
                                value={settings['Locations.ImageUrl'] || ''}
                                onChange={e => onFieldChange('Locations.ImageUrl', e.target.value)}
                                placeholder="/location.webp"
                                className="w-full px-3 py-1.5 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => onOpenMediaPicker('locations')}
                                    className="px-3 py-1.5 text-xs font-medium text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shadow-sm"
                                >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    {t('siteContent.common.chooseFromMedia')}
                                </button>
                                {settings['Locations.ImageUrl'] && (
                                    <button
                                        type="button"
                                        onClick={() => onFieldChange('Locations.ImageUrl', '')}
                                        className="px-2.5 py-1.5 text-xs text-text-caption hover:text-text-heading border border-border-subtle rounded-lg"
                                    >
                                        {t('siteContent.common.resetDefault')}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Locations list */}
                <div className="pt-4 border-t border-border-subtle">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                        <div>
                            <h4 className="font-heading font-bold text-text-heading text-sm">
                                {t('siteContent.locations.listTitle')}
                            </h4>
                            <p className="text-xs text-text-caption">
                                {t('siteContent.locations.listSubtitle')}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingLocation({
                                    city: '',
                                    description: '',
                                    highlight: ''
                                });
                                setEditingLocationIndex(null);
                                setIsModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg transition-all self-end sm:self-auto"
                        >
                            <Plus className="w-4 h-4" />
                            {t('siteContent.locations.addLocation')}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {locations.map((loc, idx) => {
                            const localized = resolveItemTranslation(loc, editLang);
                            return (
                            <div
                                key={idx}
                                className="bg-background border border-border-subtle rounded-xl p-4 flex flex-col justify-between hover:border-secondary/50 transition-colors group"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <h5 className="font-heading font-bold text-text-heading text-base flex items-center gap-1.5">
                                            <MapPin className="w-4 h-4 text-secondary shrink-0" />
                                            <span>{localized.city}</span>
                                        </h5>
                                        {localized.highlight && (
                                            <span className="px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[11px] font-semibold shrink-0">
                                                {localized.highlight}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-text-caption line-clamp-3">
                                        {localized.description}
                                    </p>
                                </div>

                                <div className="flex items-center justify-end gap-2 pt-3 mt-3 border-t border-border-subtle">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingLocation(loc);
                                            setEditingLocationIndex(idx);
                                            setIsModalOpen(true);
                                        }}
                                        className="p-1.5 text-text-caption hover:text-secondary rounded transition-colors"
                                        title={t('siteContent.common.edit')}
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteLocation(idx)}
                                        className="p-1.5 text-text-caption hover:text-destructive rounded transition-colors"
                                        title={t('siteContent.common.delete')}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            );
                        })}
                    </div>

                    {locations.length === 0 && (
                        <p className="text-center py-8 text-xs text-text-caption">
                            {t('siteContent.locations.empty')}
                        </p>
                    )}
                </div>
            </div>

            <LocationEditModal
                isOpen={isModalOpen}
                location={editingLocation}
                isEditing={editingLocationIndex !== null}
                initialLang={editLang}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingLocation(null);
                    setEditingLocationIndex(null);
                }}
                onSave={handleSaveLocation}
            />
        </div>
    );
};
