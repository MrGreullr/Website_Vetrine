import React from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AboutQuote } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { readItemFieldForLang } from '@/features/settings/settingsLocalization';

interface AboutQuotesListProps {
    quotes: AboutQuote[];
    editLang?: SupportedLang;
    onAdd: () => void;
    onUpdate: (index: number, field: keyof AboutQuote, value: string) => void;
    onDelete: (index: number) => void;
    onMove: (index: number, direction: 'up' | 'down') => void;
    onResetDefaults: () => void;
}

export const AboutQuotesList: React.FC<AboutQuotesListProps> = ({
    quotes,
    editLang = 'en',
    onAdd,
    onUpdate,
    onDelete,
    onMove,
    onResetDefaults
}) => {
    const { t } = useTranslation();

    return (
        <div className="pt-4 border-t border-border-subtle space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h4 className="font-heading font-bold text-text-heading text-sm flex items-center gap-2">
                        <span>{t('siteContent.hero.quotesHeading')}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-semibold">
                            {quotes.length}
                        </span>
                    </h4>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('siteContent.hero.quotesSubheading')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="px-3 py-1.5 text-xs font-medium text-secondary-foreground bg-secondary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-all"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t('siteContent.hero.addQuote')}
                </button>
            </div>

            <div className="space-y-3.5">
                {quotes.map((quote, idx) => (
                    <div
                        key={idx}
                        className="bg-background border border-border-subtle rounded-xl p-4 space-y-3 border-s-4 border-s-secondary relative transition-all shadow-xs"
                    >
                        <div className="flex items-center justify-between pb-2 border-b border-border-subtle/50">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-secondary tracking-wide uppercase">
                                    {t('siteContent.hero.quoteItem', { index: idx + 1 })}
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => onMove(idx, 'up')}
                                    className="p-1 text-text-caption hover:text-text-heading disabled:opacity-30 disabled:cursor-not-allowed rounded"
                                    title={t('siteContent.common.moveUp')}
                                >
                                    <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    disabled={idx === quotes.length - 1}
                                    onClick={() => onMove(idx, 'down')}
                                    className="p-1 text-text-caption hover:text-text-heading disabled:opacity-30 disabled:cursor-not-allowed rounded"
                                    title={t('siteContent.common.moveDown')}
                                >
                                    <ChevronDown className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDelete(idx)}
                                    className="p-1 text-rose-500 hover:text-rose-600 rounded ms-1"
                                    title={t('siteContent.common.delete')}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2">
                                <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                    {t('siteContent.hero.quoteTitleLabel')}
                                </label>
                                <input
                                    type="text"
                                    value={readItemFieldForLang(quote, 'title', editLang)}
                                    onChange={e => onUpdate(idx, 'title', e.target.value)}
                                    placeholder={t('siteContent.hero.quoteTitlePlaceholder')}
                                    className="w-full px-3 py-1.5 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                    {t('siteContent.hero.quoteAuthorLabel')}
                                </label>
                                <input
                                    type="text"
                                    value={readItemFieldForLang(quote, 'author', editLang)}
                                    onChange={e => onUpdate(idx, 'author', e.target.value)}
                                    placeholder={t('siteContent.hero.quoteAuthorPlaceholder')}
                                    className="w-full px-3 py-1.5 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold text-text-caption uppercase tracking-wider mb-1">
                                {t('siteContent.hero.quoteTextLabel')}
                            </label>
                            <textarea
                                rows={2}
                                value={readItemFieldForLang(quote, 'text', editLang)}
                                onChange={e => onUpdate(idx, 'text', e.target.value)}
                                placeholder={t('siteContent.hero.quoteTextPlaceholder')}
                                className="w-full px-3 py-1.5 text-xs bg-card border border-border-subtle rounded-lg focus:outline-none focus:border-secondary"
                            />
                        </div>
                    </div>
                ))}

                {quotes.length === 0 && (
                    <div className="text-center py-6 border border-dashed border-border-subtle rounded-xl text-text-caption text-xs">
                        {t('siteContent.hero.noQuotes')}
                        <button
                            type="button"
                            onClick={onResetDefaults}
                            className="block mx-auto mt-2 text-secondary underline font-semibold"
                        >
                            {t('siteContent.hero.loadDefaultQuotes')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
