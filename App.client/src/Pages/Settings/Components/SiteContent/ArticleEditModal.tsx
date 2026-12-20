import React, { useState } from 'react';
import {
    Image as ImageIcon,
    Tag,
    Calendar,
    AlertCircle,
    X,
    FileText
} from 'lucide-react';
import type { SiteArticle } from '@/features/settings/siteSettings.service';
import { useTranslation } from 'react-i18next';
import { PromoBadge } from '@/components/common/PromoBadge';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { useLanguageStore, type SupportedLang } from '@/stores/language.store';
import { ActiveLanguageTabs, resolveActiveEditLang } from '@/components/common/LocalizedField';
import { readItemFieldForLang, writeItemFieldForLang } from '@/features/settings/settingsLocalization';

interface ArticleEditModalProps {
    isOpen: boolean;
    article: SiteArticle | null;
    initialLang?: SupportedLang;
    onClose: () => void;
    onSave: (article: SiteArticle) => void;
    onOpenMediaPicker: () => void;
}

export const ArticleEditModal: React.FC<ArticleEditModalProps> = ({
    isOpen,
    article,
    initialLang = 'en',
    onClose,
    onSave,
    onOpenMediaPicker
}) => {
    const { t } = useTranslation();
    const { campaignInfo } = useSiteSettings();
    const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);
    const [editLang, setEditLang] = useState<SupportedLang>(initialLang);
    const [prevArticle, setPrevArticle] = useState<SiteArticle | null>(null);
    const [formData, setFormData] = useState<SiteArticle>(() => article || {
        id: '',
        title: '',
        category: 'Product',
        date: '',
        summary: '',
        content: '',
        imageUrl: '/hero-residence-placeholder.webp'
    });
    const [formErrors, setFormErrors] = useState<{
        title?: string;
        summary?: string;
        content?: string;
    }>({});
    const [imageError, setImageError] = useState(false);

    if (article !== prevArticle) {
        setPrevArticle(article);
        setEditLang(resolveActiveEditLang(initialLang, enabledLanguages));
        if (article) {
            setFormData(article);
            setFormErrors({});
            setImageError(false);
        }
    }

    if (!isOpen || !article) return null;

    const activeLang = resolveActiveEditLang(editLang, enabledLanguages);

    const handleFieldChange = (field: keyof SiteArticle, value: string | boolean) => {
        if (
            typeof value === 'string' &&
            (field === 'title' || field === 'category' || field === 'date' || field === 'summary' || field === 'content' || field === 'discountBadgeText')
        ) {
            setFormData(prev => writeItemFieldForLang(prev, field, activeLang, value));
        } else {
            setFormData(prev => ({ ...prev, [field]: value }));
        }
        if (formErrors[field as keyof typeof formErrors]) {
            setFormErrors(prev => ({ ...prev, [field]: undefined }));
        }
        if (field === 'imageUrl') {
            setImageError(false);
        }
    };

    const handleSetCurrentDate = () => {
        const localeMap: Record<SupportedLang, string> = { fr: 'fr-FR', en: 'en-US', ar: 'ar-DZ' };
        const currentMonthYear = new Date().toLocaleDateString(localeMap[activeLang] || 'fr-FR', { month: 'long', year: 'numeric' });
        const capitalizedDate = currentMonthYear.charAt(0).toUpperCase() + currentMonthYear.slice(1);
        handleFieldChange('date', capitalizedDate);
    };

    const currentTitle = readItemFieldForLang(formData, 'title', activeLang);
    const currentCategory = readItemFieldForLang(formData, 'category', activeLang) || formData.category || 'Product';
    const currentDate = readItemFieldForLang(formData, 'date', activeLang);
    const currentDiscountText = readItemFieldForLang(formData, 'discountBadgeText', activeLang);
    const currentSummary = readItemFieldForLang(formData, 'summary', activeLang);
    const currentContent = readItemFieldForLang(formData, 'content', activeLang);

    const validate = (): boolean => {
        const errors: typeof formErrors = {};
        const fallbackTitle = currentTitle.trim() || formData.title.trim();
        const fallbackSummary = currentSummary.trim() || formData.summary.trim();
        const fallbackContent = currentContent.trim() || formData.content.trim();

        if (!fallbackTitle) {
            errors.title = t('siteContent.news.errTitleRequired');
        } else if (fallbackTitle.length < 5) {
            errors.title = t('siteContent.news.errTitleMin');
        }

        if (!fallbackSummary) {
            errors.summary = t('siteContent.news.errSummaryRequired');
        } else if (fallbackSummary.length < 15) {
            errors.summary = t('siteContent.news.errSummaryMin');
        }

        if (!fallbackContent) {
            errors.content = t('siteContent.news.errContentRequired');
        } else if (fallbackContent.length < 20) {
            errors.content = t('siteContent.news.errContentMin');
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        onSave(formData);
    };

    const hasErrors = Object.values(formErrors).some(Boolean);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
        >
            <div className="bg-card border border-border-subtle rounded-2xl w-full max-w-xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
                    <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary shrink-0" />
                        <div>
                            <h3 className="font-heading font-bold text-lg text-text-heading">
                                {formData.id ? t('siteContent.news.modalEditTitle') : t('siteContent.news.modalAddTitle')}
                            </h3>
                            <p className="text-xs text-text-caption">
                                {t('siteContent.news.modal.subtitle')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <ActiveLanguageTabs
                            activeLang={activeLang}
                            onChange={setEditLang}
                            compact
                            hasValueForLang={(code) => Boolean(readItemFieldForLang(formData, 'title', code).trim())}
                        />
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 text-text-caption hover:text-text-heading rounded-lg hover:bg-surface-raised transition-colors cursor-pointer"
                            title={t('siteContent.news.modal.closeTooltip')}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {hasErrors && (
                    <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{t('siteContent.news.modal.validationBanner')}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} dir={activeLang === 'ar' ? 'rtl' : 'ltr'} className="space-y-4">
                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-text-heading">
                                {t('siteContent.news.modal.titleLabel', { lang: activeLang.toUpperCase() })} <span className="text-destructive">*</span>
                            </label>
                            <span className="text-[11px] text-text-caption">{currentTitle.length} / 120</span>
                        </div>
                        <input
                            type="text"
                            maxLength={120}
                            value={currentTitle}
                            onChange={e => handleFieldChange('title', e.target.value)}
                            placeholder={formData.title || t('siteContent.news.modal.titlePlaceholder')}
                            className={`w-full px-3 py-2 text-sm bg-background border rounded-lg focus:outline-none transition-colors ${
                                formErrors.title ? 'border-destructive' : 'border-border-subtle focus:border-primary'
                            }`}
                        />
                        {formErrors.title && (
                            <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> {formErrors.title}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-text-heading mb-1">
                                {t('siteContent.news.modal.categoryLabel', { lang: activeLang.toUpperCase() })}
                            </label>
                            <select
                                value={currentCategory}
                                onChange={e => handleFieldChange('category', e.target.value)}
                                className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-primary"
                            >
                                <option value="Product">{t('siteContent.news.modal.categories.Product')}</option>
                                <option value="Engineering">{t('siteContent.news.modal.categories.Engineering')}</option>
                                <option value="Architecture">{t('siteContent.news.modal.categories.Architecture')}</option>
                                <option value="Security">{t('siteContent.news.modal.categories.Security')}</option>
                                <option value="Infrastructure">{t('siteContent.news.modal.categories.Infrastructure')}</option>
                                <option value="Announcement">{t('siteContent.news.modal.categories.Announcement')}</option>
                            </select>
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-xs font-semibold text-text-heading">
                                    {t('siteContent.news.modal.dateLabel', { lang: activeLang.toUpperCase() })}
                                </label>
                                <button
                                    type="button"
                                    onClick={handleSetCurrentDate}
                                    className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                                >
                                    <Calendar className="w-3 h-3" /> {t('siteContent.news.modal.todayBtn')}
                                </button>
                            </div>
                            <input
                                type="text"
                                value={currentDate}
                                onChange={e => handleFieldChange('date', e.target.value)}
                                placeholder={formData.date || t('siteContent.news.modal.datePlaceholder')}
                                className="w-full px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-primary"
                            />
                        </div>
                    </div>

                    {/* Promotional / Special Offer Badge Toggle */}
                    <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-text-heading">
                                <input
                                    type="checkbox"
                                    checked={formData.hasDiscountBadge ?? false}
                                    onChange={e => handleFieldChange('hasDiscountBadge', e.target.checked)}
                                    className="h-4 w-4 text-primary rounded border-primary/50 cursor-pointer"
                                />
                                <span className="flex items-center gap-1.5">
                                    <Tag className="w-3.5 h-3.5 text-primary" />
                                    {t('siteContent.news.modal.promoToggle')}
                                </span>
                            </label>

                            {formData.hasDiscountBadge && (
                                <PromoBadge
                                    text={campaignInfo.getEffectiveOfferName(currentDiscountText || formData.discountBadgeText)}
                                    size="sm"
                                />
                            )}
                        </div>

                        {formData.hasDiscountBadge && (
                            <div>
                                <label className="block text-[11px] font-semibold text-text-caption mb-1">
                                    {t('siteContent.news.modal.promoCustomLabel', { lang: activeLang.toUpperCase() })}
                                </label>
                                <input
                                    type="text"
                                    maxLength={50}
                                    value={currentDiscountText}
                                    onChange={e => handleFieldChange('discountBadgeText', e.target.value)}
                                    placeholder={formData.discountBadgeText || t('siteContent.news.modal.promoPlaceholder')}
                                    className="w-full px-3 py-1.5 text-xs bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-primary"
                                />
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-heading mb-1">
                            {t('siteContent.news.modal.coverLabel')}
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={formData.imageUrl || ''}
                                onChange={e => handleFieldChange('imageUrl', e.target.value)}
                                placeholder={t('siteContent.news.modal.coverPlaceholder')}
                                className="flex-1 px-3 py-2 text-sm bg-background border border-border-subtle rounded-lg focus:outline-none focus:border-primary"
                            />
                            <button
                                type="button"
                                onClick={onOpenMediaPicker}
                                className="px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary hover:brightness-110 rounded-lg inline-flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                            >
                                <ImageIcon className="w-3.5 h-3.5" />
                                {t('siteContent.news.modal.mediaBtn')}
                            </button>
                        </div>

                        {formData.imageUrl && !imageError && (
                            <div className="relative h-28 w-full rounded-lg overflow-hidden border border-border-subtle bg-surface-raised mt-2 group">
                                <img
                                    src={formData.imageUrl}
                                    alt={t('siteContent.news.modal.coverAlt')}
                                    className="w-full h-full object-cover"
                                    onError={() => setImageError(true)}
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between px-3">
                                    <span className="text-[11px] text-white font-medium">{t('siteContent.news.modal.livePreview')}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleFieldChange('imageUrl', '')}
                                        className="px-2 py-1 text-[11px] bg-destructive/90 text-white rounded hover:bg-destructive transition-colors cursor-pointer"
                                    >
                                        {t('siteContent.news.modal.removeImage')}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-text-heading">
                                {t('siteContent.news.modal.summaryLabel', { lang: activeLang.toUpperCase() })} <span className="text-destructive">*</span>
                            </label>
                            <span className="text-[11px] text-text-caption">{currentSummary.length} / 350</span>
                        </div>
                        <textarea
                            rows={2}
                            maxLength={350}
                            value={currentSummary}
                            onChange={e => handleFieldChange('summary', e.target.value)}
                            placeholder={formData.summary || t('siteContent.news.modal.summaryPlaceholder')}
                            className={`w-full px-3 py-2 text-sm bg-background border rounded-lg focus:outline-none transition-colors ${
                                formErrors.summary ? 'border-destructive' : 'border-border-subtle focus:border-primary'
                            }`}
                        />
                        {formErrors.summary && (
                            <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> {formErrors.summary}
                            </p>
                        )}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-semibold text-text-heading">
                                {t('siteContent.news.modal.contentLabel', { lang: activeLang.toUpperCase() })} <span className="text-destructive">*</span>
                            </label>
                            <span className="text-[11px] text-text-caption">{t('siteContent.news.modal.charsCount', { count: currentContent.length })}</span>
                        </div>
                        <textarea
                            rows={4}
                            value={currentContent}
                            onChange={e => handleFieldChange('content', e.target.value)}
                            placeholder={formData.content || t('siteContent.news.modal.contentPlaceholder')}
                            className={`w-full px-3 py-2 text-sm bg-background border rounded-lg focus:outline-none transition-colors ${
                                formErrors.content ? 'border-destructive' : 'border-border-subtle focus:border-primary'
                            }`}
                        />
                        {formErrors.content && (
                            <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> {formErrors.content}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-subtle">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs font-semibold text-text-caption hover:text-text-heading transition-colors cursor-pointer"
                        >
                            {t('siteContent.cancel')}
                        </button>
                        <button
                            type="submit"
                            className="px-5 py-2 text-xs font-bold text-primary-foreground bg-primary hover:brightness-110 rounded-lg shadow-glow transition-all cursor-pointer"
                        >
                            {t('siteContent.locations.saveBtn')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
