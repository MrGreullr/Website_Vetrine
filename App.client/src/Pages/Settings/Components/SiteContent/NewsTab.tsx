import React, { useState } from 'react';
import {
    Newspaper,
    Plus,
    Edit2,
    Trash2,
    Copy,
    Save,
    Image as ImageIcon,
    AlertTriangle,
    Check
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SiteArticle } from '@/features/settings/siteSettings.service';
import type { SupportedLang } from '@/stores/language.store';
import { resolveItemTranslation } from '@/features/settings/settingsLocalization';
import { PromoBadge } from '@/components/common/PromoBadge';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { ArticleEditModal } from './ArticleEditModal';

function generateNewsArticleId(): string {
    return `news-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface NewsTabProps {
    editLang?: SupportedLang;
    articles: SiteArticle[];
    setArticles: React.Dispatch<React.SetStateAction<SiteArticle[]>>;
    editingArticle: SiteArticle | null;
    setEditingArticle: React.Dispatch<React.SetStateAction<SiteArticle | null>>;
    isModalOpen: boolean;
    setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
    onOpenMediaPicker: () => void;
    onSave?: () => Promise<void>;
    isSaving?: boolean;
    isDirty?: boolean;
}

export const NewsTab: React.FC<NewsTabProps> = ({
    editLang = 'en',
    articles,
    setArticles,
    editingArticle,
    setEditingArticle,
    isModalOpen,
    setIsModalOpen,
    onOpenMediaPicker,
    onSave,
    isSaving,
    isDirty
}) => {
    const { t } = useTranslation();
    const { campaignInfo } = useSiteSettings();
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [copySuccessId, setCopySuccessId] = useState<string | null>(null);

    const handleSaveArticle = (savedArt: SiteArticle) => {
        const hasTitle = Boolean(
            savedArt.title?.trim() ||
            savedArt.translations?.en?.title?.trim() ||
            savedArt.translations?.ar?.title?.trim() ||
            savedArt.translations?.fr?.title?.trim()
        );
        if (!hasTitle) return;
        const normalizedArt: SiteArticle = {
            ...savedArt,
            title:
                savedArt.title?.trim() ||
                savedArt.translations?.en?.title?.trim() ||
                savedArt.translations?.fr?.title?.trim() ||
                savedArt.translations?.ar?.title?.trim() ||
                '',
            summary:
                savedArt.summary?.trim() ||
                savedArt.translations?.en?.summary?.trim() ||
                savedArt.translations?.fr?.summary?.trim() ||
                savedArt.translations?.ar?.summary?.trim() ||
                '',
            content:
                savedArt.content?.trim() ||
                savedArt.translations?.en?.content?.trim() ||
                savedArt.translations?.fr?.content?.trim() ||
                savedArt.translations?.ar?.content?.trim() ||
                '',
        };

        if (normalizedArt.id) {
            setArticles(prev => prev.map(a => a.id === normalizedArt.id ? normalizedArt : a));
        } else {
            const newArt: SiteArticle = {
                ...normalizedArt,
                id: generateNewsArticleId()
            };
            setArticles(prev => [newArt, ...prev]);
        }
        setIsModalOpen(false);
        setEditingArticle(null);
    };

    const handleDuplicateArticle = (art: SiteArticle) => {
        const duplicated: SiteArticle = {
            ...art,
            id: generateNewsArticleId(),
            title: `${art.title} ${t('siteContent.news.copySuffix')}`
        };
        setArticles(prev => [duplicated, ...prev]);
        setCopySuccessId(duplicated.id);
        setTimeout(() => setCopySuccessId(null), 2500);
    };

    const handleDeleteArticle = (id: string) => {
        setArticles(prev => prev.filter(a => a.id !== id));
        setDeletingId(null);
    };

    const handleOpenNewModal = () => {
        const localeMap: Record<SupportedLang, string> = { en: 'en-US', fr: 'fr-FR', ar: 'ar-DZ' };
        const currentMonthYear = new Date().toLocaleDateString(localeMap[editLang] || 'en-US', { month: 'long', year: 'numeric' });
        const capitalizedDate = currentMonthYear.charAt(0).toUpperCase() + currentMonthYear.slice(1);
        setEditingArticle({
            id: '',
            title: '',
            category: 'Product',
            date: capitalizedDate,
            summary: '',
            content: '',
            imageUrl: '/hero-residence-placeholder.webp'
        });
        setIsModalOpen(true);
    };

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-6 space-y-6 shadow-sm">
            {/* Header Toolbar */}
            <div className="border-b border-border-subtle pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <h3 className="font-heading font-bold text-text-heading text-base flex items-center gap-2">
                            <Newspaper className="w-4 h-4 text-primary" />
                            {t('siteContent.news.heading')}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                            {t('siteContent.news.count', { count: articles.length })}
                        </span>
                    </div>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('siteContent.news.subtitle')}
                    </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                    {onSave && (
                        <button
                            type="button"
                            onClick={() => void onSave()}
                            disabled={!isDirty || isSaving}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all shadow-sm ${
                                isDirty
                                    ? 'bg-primary text-primary-foreground hover:brightness-110 ring-2 ring-primary/30 cursor-pointer'
                                    : 'bg-surface-raised text-text-caption border border-border-subtle'
                            } disabled:opacity-40 disabled:cursor-not-allowed`}
                            title={isDirty ? t('siteContent.news.saveNewsTooltipDirty') : t('siteContent.news.saveNewsTooltipClean')}
                        >
                            {isSaving ? (
                                <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <Save className="w-3.5 h-3.5" />
                            )}
                            <span>{isSaving ? t('siteContent.saving') : t('siteContent.news.saveNewsBtn')}</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleOpenNewModal}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-primary-foreground bg-primary hover:brightness-110 rounded-lg transition-all shadow-glow cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        {t('siteContent.news.addArticle')}
                    </button>
                </div>
            </div>

            {/* Articles Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {articles.map((art) => {
                    const localized = resolveItemTranslation(art, editLang);
                    return (
                    <div
                        key={art.id}
                        className={`bg-background border rounded-xl overflow-hidden flex flex-col justify-between transition-all group ${
                            copySuccessId === art.id ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-border-subtle hover:border-primary/50'
                        }`}
                    >
                        <div>
                            <div className="relative h-32 w-full bg-surface-raised overflow-hidden border-b border-border-subtle">
                                {art.imageUrl ? (
                                    <img
                                        src={art.imageUrl}
                                        alt={localized.title}
                                        loading="lazy"
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-text-caption/40">
                                        <ImageIcon className="w-8 h-8" />
                                    </div>
                                )}
                                <div className="absolute top-2 start-2 flex flex-wrap items-center gap-1.5">
                                    <span className="px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-sm text-[10px] font-semibold text-white border border-white/10">
                                        {localized.category}
                                    </span>
                                    {art.hasDiscountBadge && (
                                        <PromoBadge
                                            text={campaignInfo.getEffectiveOfferName(localized.discountBadgeText || art.discountBadgeText)}
                                            size="sm"
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="p-4 space-y-2">
                                <div className="text-[11px] font-mono text-text-caption">{localized.date}</div>
                                <h4 className="font-heading font-bold text-text-heading text-sm line-clamp-2">
                                    {localized.title}
                                </h4>
                                <p className="text-xs text-text-caption line-clamp-3">
                                    {localized.summary}
                                </p>
                            </div>
                        </div>

                        <div className="px-4 py-3 border-t border-border-subtle bg-surface/40">
                            {deletingId === art.id ? (
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="flex items-center gap-1 text-destructive font-semibold">
                                        <AlertTriangle className="w-3.5 h-3.5" /> {t('siteContent.common.confirmDelete')}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setDeletingId(null)}
                                            className="px-2 py-1 text-text-caption hover:text-text-heading cursor-pointer"
                                        >
                                            {t('siteContent.cancel')}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteArticle(art.id)}
                                            className="px-2.5 py-1 rounded bg-destructive text-destructive-foreground font-bold cursor-pointer"
                                        >
                                            {t('siteContent.common.delete')}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between">
                                    {copySuccessId === art.id ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500 font-semibold">
                                            <Check className="w-3.5 h-3.5" /> {t('siteContent.common.duplicated')}
                                        </span>
                                    ) : <span />}
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => handleDuplicateArticle(art)}
                                            className="p-1.5 text-text-caption hover:text-primary rounded transition-colors cursor-pointer"
                                            title={t('siteContent.common.duplicate')}
                                            aria-label={`${t('siteContent.common.duplicate')} ${localized.title}`}
                                        >
                                            <Copy className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingArticle(art);
                                                setIsModalOpen(true);
                                            }}
                                            className="p-1.5 text-text-caption hover:text-primary rounded transition-colors cursor-pointer"
                                            title={t('siteContent.common.edit')}
                                            aria-label={`${t('siteContent.common.edit')} ${localized.title}`}
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeletingId(art.id)}
                                            className="p-1.5 text-text-caption hover:text-destructive rounded transition-colors cursor-pointer"
                                            title={t('siteContent.common.delete')}
                                            aria-label={`${t('siteContent.common.delete')} ${localized.title}`}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    );
                })}

                {articles.length === 0 && (
                    <div className="col-span-full py-12 text-center border border-dashed border-border-subtle rounded-xl text-text-caption text-sm">
                        {t('siteContent.news.empty')}
                    </div>
                )}
            </div>

            <ArticleEditModal
                isOpen={isModalOpen}
                article={editingArticle}
                initialLang={editLang}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingArticle(null);
                }}
                onSave={handleSaveArticle}
                onOpenMediaPicker={onOpenMediaPicker}
            />
        </div>
    );
};
