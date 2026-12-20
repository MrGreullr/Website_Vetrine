import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
    ChevronLeft, 
    ChevronRight, 
    Layers, 
    LayoutGrid, 
    List, 
    Sparkles, 
    MapPin, 
    Calendar, 
    ArrowRight, 
    CheckCircle2, 
    X, 
    Trash2, 
    ShieldCheck, 
    Cpu, 
    SlidersHorizontal,
    Box
} from 'lucide-react';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import type { CatalogItemSummaryDto, CatalogSearchFilter } from '@/features/catalog/types/catalog.type';
import { CatalogSearchBar } from '@/features/catalog/components/CatalogSearchBar';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';
import { SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { PromoBadge } from '@/components/common/PromoBadge';
import { SeoTopicChips } from '@/components/common/SeoTopicChips';
import { getResponsiveMediaUrl, getResponsiveSrcSet } from '@/utils/mediaUrl';
import { useTranslation } from 'react-i18next';
import { useLanguageStore } from '@/stores/language.store';

const MAX_COMPARISON = 3;

export default function CatalogPage() {
    const { t } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const language = useLanguageStore((s) => s.language);
    const { companyInfo, seoInfo } = useSiteSettings();
    const [items, setItems] = useState<CatalogItemSummaryDto[]>([]);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // View Mode: 'grid' or 'list'
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

    // Comparison Drawer state
    const [comparisonItems, setComparisonItems] = useState<CatalogItemSummaryDto[]>([]);

    // Inquiry Modal state
    const [inquiryItem, setInquiryItem] = useState<CatalogItemSummaryDto | null>(null);

    // Pagination State
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Filter state derived directly from URL parameters
    const activeFilters: CatalogSearchFilter = useMemo(() => ({
        searchTerm: searchParams.get('q') || searchParams.get('search') || undefined,
        location: searchParams.get('location') || undefined,
        typology: searchParams.get('typology') || undefined,
        status: searchParams.get('status') || undefined
    }), [searchParams]);

    // Reset pagination to page 1 during render when query string changes
    const [prevSearchParams, setPrevSearchParams] = useState(() => searchParams.toString());
    const currentParamsString = searchParams.toString();
    if (currentParamsString !== prevSearchParams) {
        setPrevSearchParams(currentParamsString);
        setPage(1);
    }

    // Clear filters handler
    const clearFilters = () => {
        handleSearch({});
    };

    useEffect(() => {
        const abortController = new AbortController();

        const loadData = async () => {
            setLoading(true);
            setError(null);
            try {
                const result = await CatalogService.getPublicCatalog({
                    ...activeFilters,
                    page: page,
                    pageSize: 9
                });
                
                if (!abortController.signal.aborted) {
                    setItems(result.items || []);
                    setTotalPages(result.totalPages || 1);
                    setTotalCount(result.totalCount || (result.items ? result.items.length : 0));
                }
            } catch (err) {
                if (!abortController.signal.aborted) {
                    console.error("Failed to fetch catalog", err);
                    setError("Unable to load the catalog solutions. Please try again later.");
                }
            } finally {
                if (!abortController.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => {
            abortController.abort();
        };
    }, [page, activeFilters, language]);

    const handleSearch = (newFilters: CatalogSearchFilter) => {
        setPage(1);
        const params = new URLSearchParams();
        if (newFilters.searchTerm) params.set('q', newFilters.searchTerm);
        if (newFilters.location) params.set('location', newFilters.location);
        if (newFilters.typology) params.set('typology', newFilters.typology);
        if (newFilters.status) params.set('status', newFilters.status);
        setSearchParams(params);
    };

    const handleCompareToggle = (item: CatalogItemSummaryDto) => {
        setComparisonItems((prev) => {
            const alreadyCompared = prev.some((it) => it.id === item.id);
            if (alreadyCompared) {
                return prev.filter((it) => it.id !== item.id);
            }
            if (prev.length >= MAX_COMPARISON) {
                return prev;
            }
            return [...prev, item];
        });
    };

    const comparedIds = useMemo(
        () => new Set(comparisonItems.map((p) => p.id)),
        [comparisonItems]
    );

    return (
        <div className="flex flex-col w-full bg-background min-h-screen text-foreground selection:bg-secondary selection:text-surface">
            <SeoHelmet
                meta={seoConfig.residences({
                    brandName: companyInfo.name,
                    baseUrl: seoInfo.baseUrl,
                    customTitle: seoInfo.routes.catalogTitle,
                    customDescription: seoInfo.routes.catalogDesc,
                    globalKeywords: seoInfo.globalKeywords,
                    googleVerification: seoInfo.googleVerification,
                })}
            />

            {/* 1. Cinematic Hero Header */}
            <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 bg-zinc-950 text-white overflow-hidden border-b border-border/20">
                <img
                    src="/hero-residence-placeholder.webp"
                    alt={t('catalogPage.heroTitle', 'Catalog Solutions Showcase')}
                    width={1080}
                    height={675}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-25"
                />
                <div className="absolute inset-0 bg-radial-at-c from-secondary/10 via-transparent to-transparent opacity-40 pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-zinc-950/70 to-transparent pointer-events-none" />
                
                <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 relative z-10">
                    <div className="max-w-3xl space-y-5">
                        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.08] text-white tracking-tight">
                            {t('catalogPage.heroTitlePart1', 'Explore Curated')}{' '}
                            <span className="italic text-secondary font-normal">{t('catalogPage.heroTitleAccent', 'Solutions')}</span>
                        </h1>

                        <p className="text-white/80 text-base sm:text-lg font-light leading-relaxed max-w-2xl">
                            {t('catalogPage.heroSubtitle', 'Browse modular architectures, high-performance infrastructure templates, and production-ready enterprise systems tailored for scale.')}
                        </p>
                    </div>
                </div>
            </section>

            {/* 2. Structured Filter & Search Bar */}
            <section className="relative z-20 max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 -mt-10 mb-8 sm:mb-12 w-full">
                <CatalogSearchBar
                    variant="catalog"
                    initialFilters={activeFilters}
                    onSearch={handleSearch}
                />
                
                <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 border-t border-border/30 text-xs text-muted-foreground">
                    <div className="font-semibold uppercase tracking-wider">
                        {loading ? (
                            <span>{t('catalogPage.refreshing', 'Refreshing catalog solutions...')}</span>
                        ) : (
                            <span>
                                <strong className="text-foreground font-bold">{totalCount || items.length}</strong>{' '}
                                {t('catalogPage.solutionsAvailable', { count: totalCount || items.length, defaultValue: 'solutions available' })}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-1.5 bg-surface border border-border/40 p-1 rounded-xl">
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                viewMode === 'grid'
                                    ? 'bg-secondary text-surface shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title={t('catalogPage.gridView', 'Grid View')}
                            aria-label={t('catalogPage.gridView', 'Grid View')}
                            aria-pressed={viewMode === 'grid'}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                viewMode === 'list'
                                    ? 'bg-secondary text-surface shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title={t('catalogPage.listView', 'List View')}
                            aria-label={t('catalogPage.listView', 'List View')}
                            aria-pressed={viewMode === 'list'}
                        >
                            <List className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </section>

            {/* 3. Catalog Listing */}
            <section id="catalog-listing" className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 pb-16 md:pb-24 w-full flex-1">
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div key={n} className="bg-surface-raised border border-border/30 rounded-2xl overflow-hidden animate-pulse flex flex-col shadow-sm">
                                <div className="aspect-[16/10] bg-muted/40" />
                                <div className="p-6 space-y-4">
                                    <div className="h-4 bg-muted/50 rounded w-1/3" />
                                    <div className="h-6 bg-muted/60 rounded w-3/4" />
                                    <div className="h-3 bg-muted/30 rounded w-full" />
                                    <div className="grid grid-cols-2 gap-2 pt-2">
                                        <div className="h-8 bg-muted/30 rounded-lg" />
                                        <div className="h-8 bg-muted/30 rounded-lg" />
                                    </div>
                                    <div className="pt-4 border-t border-border/20 flex justify-between">
                                        <div className="h-4 bg-muted/30 rounded w-1/4" />
                                        <div className="h-4 bg-muted/40 rounded w-1/4" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className="py-16 text-center border border-destructive/20 bg-destructive/5 rounded-2xl max-w-xl mx-auto p-8">
                        <p className="text-destructive font-medium mb-4">{error}</p>
                        <button 
                            type="button"
                            onClick={() => handleSearch(activeFilters)}
                            className="px-6 py-2.5 bg-secondary text-surface font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 transition-all shadow-md cursor-pointer"
                        >
                            {t('catalogPage.retry', 'Retry Request')}
                        </button>
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-24 text-center border border-border/40 rounded-3xl p-10 max-w-xl mx-auto bg-surface-raised flex flex-col items-center">
                        <Box className="w-12 h-12 text-secondary/60 mb-4" />
                        <h3 className="font-serif text-2xl font-bold text-foreground mb-2">{t('catalog.noResultsTitle', 'No items found')}</h3>
                        <p className="text-xs text-muted-foreground mb-6 font-light leading-relaxed">
                            {t('catalog.noResultsDesc', 'No catalog items match your search criteria. Try modifying your filter parameters or resetting them.')}
                        </p>
                        <button 
                            type="button"
                            onClick={clearFilters}
                            className="px-6 py-2.5 bg-secondary text-surface font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 transition-all shadow-md cursor-pointer"
                        >
                            {t('catalog.clearFilters', 'Reset Filters')}
                        </button>
                    </div>
                ) : viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {items.map((item) => (
                            <CatalogItemCard
                                key={item.id}
                                item={item}
                                isCompared={comparedIds.has(item.id)}
                                onCompareToggle={() => handleCompareToggle(item)}
                                onInquiry={() => setInquiryItem(item)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="space-y-6">
                        {items.map((item) => (
                            <CatalogItemRow
                                key={item.id}
                                item={item}
                                isCompared={comparedIds.has(item.id)}
                                onCompareToggle={() => handleCompareToggle(item)}
                                onInquiry={() => setInquiryItem(item)}
                            />
                        ))}
                    </div>
                )}

                {/* 4. Pagination */}
                {!loading && items.length > 0 && totalPages > 1 && (
                    <div className="mt-20 flex items-center justify-center gap-2">
                        <button 
                            type="button"
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="p-2.5 border border-border/40 rounded-xl text-foreground hover:bg-secondary hover:text-surface hover:border-secondary transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            aria-label="Previous Page"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        
                        <div className="flex items-center gap-1.5 px-4">
                            {[...Array(totalPages)].map((_, i) => (
                                <button
                                    type="button"
                                    key={i}
                                    onClick={() => setPage(i + 1)}
                                    className={`w-9 h-9 flex items-center justify-center text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                                        page === i + 1 
                                            ? 'bg-secondary text-surface border border-secondary shadow-md' 
                                            : 'text-muted-foreground hover:bg-muted border border-transparent'
                                    }`}
                                    aria-current={page === i + 1 ? 'page' : undefined}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>

                        <button 
                            type="button"
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="p-2.5 border border-border/40 rounded-xl text-foreground hover:bg-secondary hover:text-surface hover:border-secondary transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            aria-label="Next Page"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </section>

            {/* 5. Trust & Enterprise Guarantees Banner */}
            <section className="border-t border-border/30 bg-surface-raised/50 py-16 px-6 sm:px-8 md:px-12 lg:px-16">
                <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="flex items-start gap-4">
                        <div className="p-3 rounded-2xl bg-secondary/15 text-secondary border border-secondary/25 shrink-0">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-foreground text-sm uppercase tracking-wide">{t('catalogPage.guarantee1Title', 'Enterprise Compliance')}</h4>
                            <p className="text-xs text-muted-foreground mt-1 font-light leading-relaxed">
                                {t('catalogPage.guarantee1Desc', 'Formally validated against rigorous security standards and modern architecture blueprints.')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="p-3 rounded-2xl bg-secondary/15 text-secondary border border-secondary/25 shrink-0">
                            <Cpu className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-foreground text-sm uppercase tracking-wide">{t('catalogPage.guarantee2Title', 'Modular Scalability')}</h4>
                            <p className="text-xs text-muted-foreground mt-1 font-light leading-relaxed">
                                {t('catalogPage.guarantee2Desc', 'Decoupled domain models and extensible APIs designed to accommodate customized business requirements.')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="p-3 rounded-2xl bg-secondary/15 text-secondary border border-secondary/25 shrink-0">
                            <SlidersHorizontal className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-foreground text-sm uppercase tracking-wide">{t('catalogPage.guarantee3Title', 'Dynamic Customization')}</h4>
                            <p className="text-xs text-muted-foreground mt-1 font-light leading-relaxed">
                                {t('catalogPage.guarantee3Desc', 'Fully configurable palettes, custom brand tokens, and centralized enterprise backoffice controls.')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="p-3 rounded-2xl bg-secondary/15 text-secondary border border-secondary/25 shrink-0">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-foreground text-sm uppercase tracking-wide">{t('catalogPage.guarantee4Title', 'Zero Domain Lock-In')}</h4>
                            <p className="text-xs text-muted-foreground mt-1 font-light leading-relaxed">
                                {t('catalogPage.guarantee4Desc', 'Fully agnostic boilerplate foundation adaptable to any commercial showcase or digital catalog.')}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. Comparison Drawer Component */}
            {comparisonItems.length > 0 && (
                <aside className="fixed bottom-6 right-6 z-40 max-w-4xl w-[calc(100vw-3rem)]" aria-label={t('catalogPage.compareAria', 'Catalog Comparison')}>
                    <div className="bg-[#181614]/95 text-white rounded-2xl shadow-2xl border border-secondary/35 p-4 md:p-6 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5">
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-secondary text-surface flex items-center justify-center font-bold text-xs shadow-md">
                                    {comparisonItems.length}
                                </div>
                                <div>
                                    <h4 className="font-serif font-bold text-sm text-white flex items-center gap-2">
                                        <Layers className="w-4 h-4 text-secondary" />
                                        {t('catalogPage.compareTitle', 'Compare Solutions')} ({comparisonItems.length}/3)
                                    </h4>
                                    <p className="text-[11px] text-white/60 font-light">
                                        {t('catalogPage.compareSubtitle', 'Review specifications side-by-side')}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setComparisonItems([])}
                                    className="p-2 border border-white/20 text-white/70 hover:text-destructive hover:border-destructive rounded-xl transition-colors cursor-pointer"
                                    title={t('catalogPage.clearComparison', 'Clear Comparison')}
                                    aria-label={t('catalogPage.clearComparison', 'Clear Comparison')}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {comparisonItems.map((item) => (
                                <div key={item.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col justify-between space-y-2">
                                    <div>
                                        <span className="text-[10px] text-secondary font-mono uppercase tracking-wider block">
                                            {item.location || t('catalogPage.globalZone', 'Global Zone')}
                                        </span>
                                        <h5 className="font-bold text-xs text-white truncate mt-0.5">{item.name}</h5>
                                        <p className="text-[11px] text-white/70 line-clamp-1 mt-1">{item.shortDescription}</p>
                                    </div>
                                    <div className="flex items-center justify-between pt-2 border-t border-white/10">
                                        <Link
                                            to={`/catalog/${item.slug || item.id}`}
                                            className="text-[11px] font-semibold text-secondary hover:underline inline-flex items-center gap-1"
                                        >
                                            {t('catalogPage.viewDetails', 'View Details')} <ArrowRight className="w-3 h-3" />
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => handleCompareToggle(item)}
                                            className="text-[10px] text-white/50 hover:text-white"
                                        >
                                            {t('catalogPage.remove', 'Remove')}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </aside>
            )}

            <SeoTopicChips
                title={t('catalogPage.popularSearches', 'Popular Searches & Categories')}
                showGoogleReviewCta
            />

            {/* 7. Dedicated Inquiry Modal */}
            {inquiryItem && (
                <CatalogInquiryModal
                    item={inquiryItem}
                    onClose={() => setInquiryItem(null)}
                />
            )}
        </div>
    );
}

// ---------------------------------------------------------
// Subcomponent: Catalog Item Card (Grid View)
// ---------------------------------------------------------
interface ItemCardProps {
    item: CatalogItemSummaryDto;
    isCompared: boolean;
    onCompareToggle: () => void;
    onInquiry: () => void;
}

function CatalogItemCard({ item, isCompared, onCompareToggle, onInquiry }: ItemCardProps) {
    const { t } = useTranslation();
    const heroImage = item.heroImageUrl || '/hero-residence-placeholder.webp';
    const detailUrl = `/catalog/${item.slug || item.id}`;

    return (
        <article className="group relative bg-surface-raised border border-border/40 rounded-2xl overflow-hidden hover:border-secondary/60 transition-all duration-300 flex flex-col shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer">
            <Link
                to={detailUrl}
                aria-label={item.name}
                className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-2xl"
            />
            {/* Visual Box */}
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                <img
                    src={getResponsiveMediaUrl(heroImage, 640)}
                    srcSet={getResponsiveSrcSet(heroImage)}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    alt={item.name}
                    width={640}
                    height={400}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/hero-residence-placeholder.webp'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-85 group-hover:opacity-90 transition-opacity" />

                {/* Top Badges */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="bg-surface/90 backdrop-blur-md text-foreground text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-lg border border-border/50 shadow-md">
                            {item.status || t('catalogPage.activeStatus', 'Active')}
                        </span>
                        {item.hasDiscount && (
                            <PromoBadge text={item.discountText || t('catalogPage.specialOffer', 'Special Offer')} size="sm" />
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onCompareToggle();
                        }}
                        className={`relative z-20 pointer-events-auto p-2 rounded-lg backdrop-blur-md transition-all shadow-md cursor-pointer ${
                            isCompared
                                ? 'bg-secondary text-surface font-bold ring-2 ring-secondary'
                                : 'bg-surface/85 text-foreground hover:bg-secondary hover:text-surface border border-border/50'
                        }`}
                        title={isCompared ? t('catalogPage.removeCompare', 'Remove from comparison') : t('catalogPage.compareItem', 'Compare item')}
                    >
                        <Layers className="w-3.5 h-3.5" />
                    </button>
                </div>

                {/* Bottom Overlay Info */}
                <div className="absolute bottom-4 left-4 right-4 text-white">
                    <p className="flex items-center gap-1.5 text-xs text-secondary font-bold tracking-wider uppercase mb-1 drop-shadow-sm">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.location || t('catalogPage.globalZone', 'Global Zone')}</span>
                    </p>
                    <h3 className="font-serif text-2xl font-bold leading-tight text-white group-hover:text-secondary transition-colors duration-300 drop-shadow-md">
                        {item.name}
                    </h3>
                </div>
            </div>

            {/* Content Details */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground uppercase tracking-widest font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                        <span>{item.developer || t('catalogPage.enterpriseArch', 'Enterprise Architecture')}</span>
                    </div>

                    {item.shortDescription && (
                        <p className="text-xs text-muted-foreground font-light line-clamp-2 leading-relaxed">
                            {item.shortDescription}
                        </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-medium text-foreground">
                        <div className="flex items-center gap-2 bg-surface border border-border/30 px-3 py-2 rounded-xl">
                            <Box className="w-4 h-4 text-secondary shrink-0" />
                            <span className="truncate">{item.totalUnits > 0 ? t('catalogPage.modulesCount', { count: item.totalUnits, defaultValue: `${item.totalUnits} Modules` }) : t('catalogPage.coreSystem', 'Core System')}</span>
                        </div>
                        <div className="flex items-center gap-2 bg-surface border border-border/30 px-3 py-2 rounded-xl">
                            <Calendar className="w-4 h-4 text-secondary shrink-0" />
                            <span className="truncate">{item.deliveryDate || t('catalogPage.readyStatus', 'Ready')}</span>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-border/30 flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onInquiry();
                        }}
                        className="relative z-20 text-xs font-semibold text-muted-foreground hover:text-secondary transition-colors cursor-pointer"
                    >
                        {t('catalogPage.requestInfo', 'Request Info')}
                    </button>

                    <span
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-secondary text-primary-foreground group-hover:brightness-110 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
                    >
                        <span>{t('catalogPage.details', 'Details')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                </div>
            </div>
        </article>
    );
}

// ---------------------------------------------------------
// Subcomponent: Catalog Item Row (List View)
// ---------------------------------------------------------
function CatalogItemRow({ item, isCompared, onCompareToggle, onInquiry }: ItemCardProps) {
    const { t } = useTranslation();
    const heroImage = item.heroImageUrl || '/hero-residence-placeholder.webp';
    const detailUrl = `/catalog/${item.slug || item.id}`;

    return (
        <article className="group relative bg-surface-raised border border-border/40 rounded-2xl overflow-hidden hover:border-secondary/60 transition-all duration-300 flex flex-col md:flex-row shadow-sm hover:shadow-lg cursor-pointer">
            <Link
                to={detailUrl}
                aria-label={item.name}
                className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-2xl"
            />
            <div className="relative md:w-72 shrink-0 aspect-[16/10] md:aspect-auto overflow-hidden bg-muted">
                <img
                    src={getResponsiveMediaUrl(heroImage, 640)}
                    srcSet={getResponsiveSrcSet(heroImage)}
                    sizes="(max-width: 768px) 100vw, 288px"
                    alt={item.name}
                    width={480}
                    height={300}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/hero-residence-placeholder.webp'; }}
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="bg-surface/90 backdrop-blur-md text-foreground text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border border-border/50">
                        {item.status || t('catalogPage.activeStatus', 'Active')}
                    </span>
                    {item.hasDiscount && (
                        <PromoBadge text={item.discountText || t('catalogPage.specialOffer', 'Offer')} size="sm" />
                    )}
                </div>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-secondary font-mono uppercase tracking-wider font-semibold">
                            {item.location || t('catalogPage.globalZone', 'Global Zone')}
                        </span>
                        <div className="flex items-center gap-2 relative z-20">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onCompareToggle();
                                }}
                                className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                                    isCompared ? 'bg-secondary text-surface border-secondary' : 'border-border/50 text-muted-foreground hover:text-foreground'
                                }`}
                                title={t('catalogPage.compareItem', 'Compare')}
                            >
                                <Layers className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    <h3 className="text-xl font-serif font-bold text-foreground group-hover:text-secondary transition-colors">
                        {item.name}
                    </h3>

                    <p className="text-xs text-muted-foreground font-light leading-relaxed line-clamp-2">
                        {item.shortDescription || t('catalogPage.rowFallbackDesc', 'Robust modular enterprise catalog item designed with clean architecture and flexible specifications.')}
                    </p>
                </div>

                <div className="pt-3 border-t border-border/20 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                            <Box className="w-3.5 h-3.5 text-secondary" />
                            {item.totalUnits > 0 ? t('catalogPage.modulesCount', { count: item.totalUnits, defaultValue: `${item.totalUnits} Modules` }) : t('catalogPage.enterpriseArch', 'Core Architecture')}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-secondary" />
                            {item.deliveryDate || t('catalogPage.readyStatus', 'Ready')}
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onInquiry();
                            }}
                            className="relative z-20 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        >
                            {t('catalogPage.inquire', 'Inquire')}
                        </button>
                        <span
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-secondary text-primary-foreground group-hover:brightness-110 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
                        >
                            <span>{t('catalogPage.viewDetails', 'View Details')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                    </div>
                </div>
            </div>
        </article>
    );
}

// ---------------------------------------------------------
// Subcomponent: Agnostic Inquiry Modal
// ---------------------------------------------------------
interface InquiryModalProps {
    item: CatalogItemSummaryDto;
    onClose: () => void;
}

function CatalogInquiryModal({ item, onClose }: InquiryModalProps) {
    const { t } = useTranslation();
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);

        try {
            await visitorSubmissionService.create({
                fullName,
                phone: phone || '+1-000-0000',
                email,
                buildingName: item.name,
                message: message || `Inquiry regarding ${item.name} (${item.location || 'Global Zone'}).`,
                type: SubmissionType.GeneralInquiry
            });
            setSubmitted(true);
        } catch (err) {
            console.error('Failed to submit inquiry', err);
            setError(t('contact.errorGeneric', 'An error occurred while submitting your inquiry. Please try again.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in" role="dialog" aria-modal="true">
            <div className="relative w-full max-w-lg bg-surface-raised rounded-3xl shadow-2xl p-6 sm:p-8 border border-border/40 text-foreground">
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    aria-label={t('dialogs.close', 'Close')}
                >
                    <X className="w-4 h-4" />
                </button>

                {!submitted ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <span className="text-xs uppercase font-mono tracking-widest text-secondary font-bold">
                                {t('catalogPage.requestInfo', 'Inquiry Request')}
                            </span>
                            <h3 className="text-xl font-serif font-bold text-foreground mt-1">
                                {item.name}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1">
                                {t('contactPage.formDescription', 'Submit your details to receive technical briefs and architectural documentation.')}
                            </p>
                        </div>

                        {error && (
                            <div className="p-3 text-xs text-destructive bg-destructive/10 rounded-xl border border-destructive/20">
                                {error}
                            </div>
                        )}

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                    {t('contact.fullName', 'Full Name')} *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                    placeholder={t('contactPage.namePlaceholder', 'Jane Doe')}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                        {t('contact.email', 'Email')} *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                        placeholder="jane@company.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                        {t('contact.phone', 'Phone')}
                                    </label>
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                        placeholder="+1 (555) 000-0000"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                    {t('contactPage.messageScope', 'Message or Inquiry Details')}
                                </label>
                                <textarea
                                    rows={3}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                    placeholder={t('contactPage.messagePlaceholder', 'Please provide additional specifications and licensing information...')}
                                />
                            </div>
                        </div>

                        <div className="pt-2 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            >
                                {t('common.cancel', 'Cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-6 py-2.5 bg-secondary text-primary-foreground font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 transition-all shadow-md disabled:opacity-50 cursor-pointer"
                            >
                                {submitting ? t('building.submitting', 'Submitting...') : t('contactPage.submitInquiry', 'Send Inquiry')}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="py-8 text-center space-y-4">
                        <div className="w-12 h-12 rounded-full bg-secondary/20 text-secondary mx-auto flex items-center justify-center">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h4 className="text-xl font-serif font-bold text-foreground">{t('contactPage.successTitle', 'Inquiry Received')}</h4>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                            {t('contactPage.successDesc', 'Thank you for your inquiry. Our team has received your request and will follow up shortly.')}
                        </p>
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-4 px-6 py-2.5 bg-secondary text-primary-foreground font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 transition-all cursor-pointer"
                        >
                            {t('dialogs.close', 'Close')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
