import React from 'react';
import { Home, Plus, Trash2, RotateCcw, Link as LinkIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AboutProgramSpec } from '@/features/settings/siteSettings.service';
import { DEFAULT_ABOUT_PROGRAM_SPECS } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { readItemFieldForLang, writeItemFieldForLang } from '@/features/settings/settingsLocalization';

interface AboutProgramSectionProps {
    settings: Record<string, string>;
    onFieldChange: (key: string, value: string) => void;
    editLang?: SupportedLang;
    specs: AboutProgramSpec[];
    setSpecs: React.Dispatch<React.SetStateAction<AboutProgramSpec[]>>;
}

export const AboutProgramSection: React.FC<AboutProgramSectionProps> = ({
    settings,
    onFieldChange,
    editLang = 'en',
    specs,
    setSpecs
}) => {
    const { t } = useTranslation();

    const handleAdd = () => {
        setSpecs(prev => [
            ...prev,
            { label: t('siteContent.about.newSpecLabel'), value: t('siteContent.about.newSpecValue') }
        ]);
    };

    const handleUpdate = (index: number, field: keyof AboutProgramSpec, value: string) => {
        setSpecs(prev => {
            const copy = [...prev];
            if (field === 'label' || field === 'value') {
                copy[index] = writeItemFieldForLang(copy[index], field, editLang, value);
            }
            return copy;
        });
    };

    const handleDelete = (index: number) => {
        if (specs.length <= 1) {
            alert(t('siteContent.about.minSpecAlert'));
            return;
        }
        setSpecs(prev => prev.filter((_, i) => i !== index));
    };

    const handleReset = () => {
        if (confirm(t('siteContent.about.resetSpecsConfirm'))) {
            setSpecs(DEFAULT_ABOUT_PROGRAM_SPECS);
        }
    };

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
            <div className="border-b border-border-subtle pb-3">
                <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                    <Home className="w-4 h-4 text-secondary" />
                    {t('siteContent.about.programTitle')}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                    {t('siteContent.about.programDesc')}
                </p>
            </div>

            <div className="space-y-5">
                {/* Titles */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.about.programBadge')}
                        </label>
                        <input
                            type="text"
                            value={settings['About.ProgramBadge'] ?? ''}
                            onChange={e => onFieldChange('About.ProgramBadge', e.target.value)}
                            placeholder={t('siteContent.about.programBadgePlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                            {t('siteContent.about.programHeading')}
                        </label>
                        <input
                            type="text"
                            value={settings['About.ProgramTitle'] ?? ''}
                            onChange={e => onFieldChange('About.ProgramTitle', e.target.value)}
                            placeholder={t('siteContent.about.programHeadingPlaceholder')}
                            className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                        {t('siteContent.about.programBody')}
                    </label>
                    <textarea
                        rows={2}
                        value={settings['About.ProgramDescription'] ?? ''}
                        onChange={e => onFieldChange('About.ProgramDescription', e.target.value)}
                        placeholder={t('siteContent.about.programBodyPlaceholder')}
                        className="w-full px-3.5 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                    />
                </div>

                {/* Specs Grid Management */}
                <div className="pt-3 border-t border-border-subtle space-y-3">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-text-caption uppercase tracking-wider">
                            {t('siteContent.about.specsHeading')}
                        </label>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-2 py-1 text-xs text-text-caption hover:text-text-heading border border-border-subtle rounded-md inline-flex items-center gap-1"
                            >
                                <RotateCcw className="w-3 h-3" />
                                {t('siteContent.reset')}
                            </button>
                            <button
                                type="button"
                                onClick={handleAdd}
                                className="px-2.5 py-1 text-xs font-semibold text-secondary-foreground bg-secondary hover:brightness-110 rounded-md inline-flex items-center gap-1"
                            >
                                <Plus className="w-3 h-3" />
                                {t('siteContent.about.addSpec')}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {specs.map((spec, idx) => (
                            <div
                                key={idx}
                                className="p-3 rounded-lg bg-surface-sunken/40 border border-border-subtle space-y-2 relative group"
                            >
                                <div className="flex items-center justify-between">
                                    <input
                                        type="text"
                                        value={readItemFieldForLang(spec, 'label', editLang)}
                                        onChange={e => handleUpdate(idx, 'label', e.target.value)}
                                        placeholder={t('siteContent.about.specLabelPlaceholder')}
                                        className="text-[11px] font-bold uppercase tracking-wider text-text-caption bg-transparent border-b border-transparent hover:border-border-subtle focus:border-secondary focus:outline-none w-full"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(idx)}
                                        className="p-1 text-destructive/60 hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                        title={t('siteContent.common.delete')}
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    value={readItemFieldForLang(spec, 'value', editLang)}
                                    onChange={e => handleUpdate(idx, 'value', e.target.value)}
                                    placeholder={t('siteContent.about.specValuePlaceholder')}
                                    className="w-full px-2.5 py-1 text-xs font-semibold bg-background border border-border-subtle rounded focus:outline-none focus:border-secondary"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Call To Action Buttons */}
                <div className="pt-3 border-t border-border-subtle space-y-3">
                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider flex items-center gap-1.5">
                        <LinkIcon className="w-3.5 h-3.5 text-secondary" />
                        {t('siteContent.about.ctaHeading')}
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Primary Button */}
                        <div className="p-3.5 rounded-xl bg-surface-sunken/30 border border-border-subtle space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">
                                {t('siteContent.about.ctaPrimary')}
                            </span>
                            <div>
                                <label className="block text-[11px] font-medium text-text-caption mb-1">
                                    {t('siteContent.common.label')}
                                </label>
                                <input
                                    type="text"
                                    value={settings['About.CtaPrimaryText'] ?? ''}
                                    onChange={e => onFieldChange('About.CtaPrimaryText', e.target.value)}
                                    placeholder={t('siteContent.about.ctaPrimaryPlaceholder')}
                                    className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-text-caption mb-1">
                                    {t('siteContent.common.link')}
                                </label>
                                <input
                                    type="text"
                                    value={settings['About.CtaPrimaryLink'] ?? '/catalog'}
                                    onChange={e => onFieldChange('About.CtaPrimaryLink', e.target.value)}
                                    placeholder="/catalog"
                                    className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>

                        {/* Secondary Button */}
                        <div className="p-3.5 rounded-xl bg-surface-sunken/30 border border-border-subtle space-y-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-text-caption">
                                {t('siteContent.about.ctaSecondary')}
                            </span>
                            <div>
                                <label className="block text-[11px] font-medium text-text-caption mb-1">
                                    {t('siteContent.common.label')}
                                </label>
                                <input
                                    type="text"
                                    value={settings['About.CtaSecondaryText'] ?? ''}
                                    onChange={e => onFieldChange('About.CtaSecondaryText', e.target.value)}
                                    placeholder={t('siteContent.about.ctaSecondaryPlaceholder')}
                                    className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-text-caption mb-1">
                                    {t('siteContent.common.link')}
                                </label>
                                <input
                                    type="text"
                                    value={settings['About.CtaSecondaryLink'] ?? '/contact'}
                                    onChange={e => onFieldChange('About.CtaSecondaryLink', e.target.value)}
                                    placeholder="/contact"
                                    className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
