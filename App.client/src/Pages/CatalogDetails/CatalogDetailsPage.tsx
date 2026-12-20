import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    ChevronLeft,
    Box,
    ShieldCheck,
    Download,
    Send,
    CheckCircle2,
    Layers,
    Cpu,
    Quote,
    Maximize2,
    X,
    ArrowRight
} from 'lucide-react';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import type { CatalogItemDisplayDto, ItemVariantDto } from '@/features/catalog/types/catalog.type';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';
import { SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { getResponsiveMediaUrl, getResponsiveSrcSet } from '@/utils/mediaUrl';
import { PromoBadge } from '@/components/common/PromoBadge';
import { SeoTopicChips } from '@/components/common/SeoTopicChips';
import { useLanguageStore } from '@/stores/language.store';
import { formatLocalizedNumber } from '@/utils/formatDate';

export default function CatalogDetailsPage() {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const language = useLanguageStore((s) => s.language);
    const { companyInfo, regionalInfo, seoInfo, campaignInfo } = useSiteSettings();
    const [item, setItem] = useState<CatalogItemDisplayDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Selected variant for inquiry or detailed inspection
    const [selectedVariant, setSelectedVariant] = useState<ItemVariantDto | null>(null);

    // Lightbox image state
    const [activeLightboxImage, setActiveLightboxImage] = useState<string | null>(null);

    // Form submission state
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        let isMounted = true;
        setLoading(true);
        setError(null);

        CatalogService.getPublicById(id)
            .then((data) => {
                if (isMounted) {
                    if (data.slug && id !== data.slug) {
                        navigate(`/catalog/${data.slug}`, { replace: true });
                    }
                    setItem(data);
                    if (data.units && data.units.length > 0) {
                        setSelectedVariant(data.units[0]);
                    }
                }
            })
            .catch((err) => {
                if (isMounted) {
                    console.error("Failed to load catalog item", err);
                    setError("Unable to load the requested catalog item. It may have been moved or archived.");
                }
            })
            .finally(() => {
                if (isMounted) {
                    setLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [id, navigate, language]);

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!item) return;

        setIsSubmitting(true);
        setSubmitError(null);

        try {
            const variantContext = selectedVariant ? ` [Variant: ${selectedVariant.title || selectedVariant.typology}]` : '';
            await visitorSubmissionService.create({
                fullName,
                phone: phone || '+1-000-0000',
                email,
                buildingName: item.name,
                message: `${variantContext} ${message || 'Requesting full specifications, licensing terms, and deployment consultation.'}`,
                type: SubmissionType.GeneralInquiry
            });
            setIsSubmitted(true);
        } catch (err) {
            console.error('Failed to submit catalog inquiry', err);
            setSubmitError('Failed to send your request. Please verify your details or contact us directly.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 animate-pulse text-foreground">
                <div className="w-16 h-16 rounded-2xl bg-secondary/20 flex items-center justify-center mb-6">
                    <Box className="w-8 h-8 text-secondary animate-spin" />
                </div>
                <h3 className="text-xl font-serif font-bold text-foreground">{t('catalogDetailsPage.loadingTitle', 'Loading Solution Monograph...')}</h3>
                <p className="text-xs text-muted-foreground mt-2">{t('catalogDetailsPage.loadingDesc', 'Retrieving architectural specifications and component data.')}</p>
            </div>
        );
    }

    if (error || !item) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-8 text-center text-foreground">
                <SeoHelmet meta={seoConfig.notFound()} />
                <div className="max-w-md p-8 rounded-3xl bg-surface-raised border border-border/50 shadow-xl space-y-4">
                    <Box className="w-12 h-12 text-destructive mx-auto" />
                    <h1 className="text-xl font-serif font-bold text-foreground">{t('catalogDetailsPage.notFoundTitle', 'Solution Not Found')}</h1>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        {error || t('catalogDetailsPage.notFoundDesc', 'The requested catalog solution could not be located.')}
                    </p>
                    <Link
                        to="/catalog"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-secondary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-md mt-2"
                    >
                        <ChevronLeft className="w-4 h-4" />
                        <span>{t('catalogDetailsPage.returnCatalog', 'Return to Catalog')}</span>
                    </Link>
                </div>
            </div>
        );
    }

    const heroImage = item.heroImageUrl || '/hero-residence-placeholder.webp';

    return (
        <div className="flex flex-col w-full bg-background min-h-screen text-foreground selection:bg-secondary selection:text-surface">
            <SeoHelmet
                meta={seoConfig.buildingDetails(item, {
                    brandName: companyInfo.name,
                    baseUrl: seoInfo.baseUrl,
                    currency: regionalInfo.currency,
                    globalKeywords: seoInfo.globalKeywords,
                    googleVerification: seoInfo.googleVerification,
                })}
            />

            {/* 1. Cinematic Hero Header with Semantic LCP Discovery */}
            <section className="relative pt-32 pb-16 md:pt-40 md:pb-24 bg-[#181614] text-white overflow-hidden border-b border-border/20">
                <img
                    src={getResponsiveMediaUrl(heroImage, 1080)}
                    srcSet={getResponsiveSrcSet(heroImage)}
                    sizes="(max-width: 640px) 720px, 100vw"
                    alt={item.name}
                    width={1600}
                    height={900}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-35 transition-transform duration-1000 scale-[1.01]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-[#181614]/80 to-[#181614]/40 pointer-events-none" />

                <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 relative z-10">
                    <nav className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/70 font-medium mb-6">
                        <Link to="/" className="hover:text-secondary transition-colors">{t('catalogDetailsPage.breadcrumbHome', 'Home')}</Link>
                        <span className="text-white/30">&gt;</span>
                        <Link to="/catalog" className="hover:text-secondary transition-colors">{t('catalogDetailsPage.breadcrumbCatalog', 'Catalog')}</Link>
                        <span className="text-white/30">&gt;</span>
                        <span className="text-secondary font-semibold">{item.name}</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                        <div className="lg:col-span-8 space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-secondary text-xs font-semibold uppercase tracking-wider">
                                    <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                                    {item.status || t('catalogPage.activeSpec', 'Active Specification')}
                                </span>
                                <span className="px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-mono uppercase tracking-wider border border-white/15">
                                    {item.location || t('catalogPage.globalZone', 'Global Zone')}
                                </span>
                                {item.hasDiscount && (
                                    <PromoBadge
                                        text={campaignInfo.getEffectiveOfferName(item.discountText)}
                                        size="md"
                                    />
                                )}
                            </div>

                            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold leading-tight text-white tracking-tight">
                                {item.name}
                            </h1>

                            <p className="text-white/80 text-base sm:text-lg font-light leading-relaxed max-w-3xl">
                                {item.shortDescription || 'Enterprise-grade architectural blueprint engineered for high maintainability, resilient operations, and domain flexibility.'}
                            </p>
                        </div>

                        <div className="lg:col-span-4 flex lg:justify-end gap-3">
                            <a
                                href="#inquiry-section"
                                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-secondary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:brightness-110 transition-all shadow-glow cursor-pointer"
                            >
                                <Send className="w-4 h-4" />
                                <span>{t('catalogDetailsPage.requestBrief', 'Request Brief')}</span>
                            </a>
                            <a
                                href="#variants-section"
                                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs uppercase tracking-wider transition-colors border border-white/20"
                            >
                                <Layers className="w-4 h-4 text-secondary" />
                                <span>{t('catalogDetailsPage.modulesCountBtn', { count: item.units?.length || 0 })}</span>
                            </a>
                        </div>
                    </div>

                    {/* Quick Stats Strip */}
                    {item.stats && item.stats.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-10 pt-8 border-t border-white/15">
                            {item.stats.map((st, idx) => (
                                <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                                    <p className="text-2xl sm:text-3xl font-serif font-bold text-secondary">{st.value}</p>
                                    <p className="text-xs text-white/70 font-mono uppercase tracking-wider mt-1">{st.label}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* 2. Overview / Vision Section */}
            {item.vision && (
                <section className="py-16 md:py-24 max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                        <div className="lg:col-span-7 space-y-6">
                            <div className="space-y-2">
                                <span className="text-xs uppercase font-mono tracking-widest text-secondary font-bold">
                                    {t('catalogDetailsPage.architectureOverview', 'Architecture Overview')}
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-serif font-bold text-foreground leading-snug">
                                    {item.vision.headline || 'System Architecture & Principles'}
                                </h2>
                            </div>

                            {item.vision.paragraphs && item.vision.paragraphs.map((p, idx) => (
                                <p key={idx} className="text-sm sm:text-base text-muted-foreground font-light leading-relaxed">
                                    {p}
                                </p>
                            ))}

                            {item.vision.quoteText && (
                                <div className="p-6 rounded-2xl bg-surface-raised border-l-4 border-l-secondary border border-border/40 shadow-sm relative overflow-hidden my-6">
                                    <Quote className="w-8 h-8 text-secondary/20 absolute -top-1 right-4 rotate-180" />
                                    <p className="italic font-serif text-base sm:text-lg text-foreground leading-relaxed relative z-10">
                                        « {item.vision.quoteText} »
                                    </p>
                                    {item.vision.quoteAuthor && (
                                        <p className="text-xs font-mono font-bold text-secondary uppercase tracking-wider mt-3">
                                            — {item.vision.quoteAuthor}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Gallery Grid */}
                        <div className="lg:col-span-5 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                {item.galleryImageUrls && item.galleryImageUrls.length > 0 ? (
                                    item.galleryImageUrls.slice(0, 4).map((url, idx) => (
                                        <div 
                                            key={idx}
                                            onClick={() => setActiveLightboxImage(url)}
                                            className="group relative aspect-square rounded-2xl overflow-hidden bg-muted cursor-pointer border border-border/40 hover:border-secondary transition-all"
                                        >
                                            <img
                                                src={url}
                                                alt={`Gallery ${idx + 1}`}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                                <Maximize2 className="w-5 h-5 text-secondary" />
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="col-span-2 aspect-[16/9] rounded-2xl overflow-hidden bg-surface-raised border border-border/40 flex items-center justify-center text-muted-foreground text-xs">
                                        No supplementary images registered
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* 3. Technical Specifications Grid */}
            {item.materials && (
                <section className="bg-surface-raised/60 py-16 md:py-24 border-y border-border/30">
                    <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 space-y-12">
                        <div className="max-w-2xl space-y-2">
                                <span className="text-xs uppercase font-mono tracking-widest text-secondary font-bold">
                                    {t('catalogDetailsPage.technicalSpecs', 'Technical Specifications')}
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
                                    {t('catalogDetailsPage.engineeringTitle', 'Engineering & Performance Standards')}
                                </h2>
                                <p className="text-xs sm:text-sm text-muted-foreground font-light leading-relaxed">
                                    {t('catalogDetailsPage.engineeringSubtitle', 'Built with industry-standard patterns, zero-mock production data integrity, and strict boundary isolation.')}
                                </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {item.materials.mainSpecs && item.materials.mainSpecs.map((spec, idx) => (
                                <div key={idx} className="p-6 rounded-2xl bg-surface border border-border/40 hover:border-secondary/50 transition-all shadow-sm space-y-3">
                                    <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center font-bold">
                                        <Cpu className="w-5 h-5" />
                                    </div>
                                    <h4 className="font-bold text-base text-foreground">{spec.title}</h4>
                                    <p className="text-xs text-muted-foreground font-light leading-relaxed">{spec.description}</p>
                                </div>
                            ))}

                            {item.materials.techHighlights && item.materials.techHighlights.map((spec, idx) => (
                                <div key={`tech-${idx}`} className="p-6 rounded-2xl bg-surface border border-border/40 hover:border-secondary/50 transition-all shadow-sm space-y-3">
                                    <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center font-bold">
                                        <ShieldCheck className="w-5 h-5" />
                                    </div>
                                    <h4 className="font-bold text-base text-foreground">{spec.title}</h4>
                                    <p className="text-xs text-muted-foreground font-light leading-relaxed">{spec.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 4. Variants / Modules Breakdown Section */}
            <section id="variants-section" className="py-16 md:py-24 max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 space-y-10">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-2">
                        <span className="text-xs uppercase font-mono tracking-widest text-secondary font-bold">
                            {t('catalogDetailsPage.solutionModulesTitle', 'Solution Modules & Variants')}
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
                            {t('catalogDetailsPage.configurableComponents', { count: item.units?.length || 0, defaultValue: `Configurable Components (${item.units?.length || 0})` })}
                        </h2>
                    </div>
                </div>

                {item.units && item.units.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {item.units.map((unit) => {
                            const isSelected = selectedVariant?.id === unit.id;
                            return (
                                <div
                                    key={unit.id}
                                    onClick={() => setSelectedVariant(unit)}
                                    className={`p-6 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-4 ${
                                        isSelected
                                            ? 'bg-surface-raised border-secondary ring-2 ring-secondary/20 shadow-lg'
                                            : 'bg-surface border-border/40 hover:border-secondary/50 shadow-sm'
                                    }`}
                                >
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded bg-secondary/15 text-secondary font-bold">
                                                {unit.typology || 'Standard'}
                                            </span>
                                            {unit.hasDiscount && (
                                                <PromoBadge text={campaignInfo.getEffectiveOfferName(unit.discountText)} size="sm" />
                                            )}
                                            <span className="text-xs text-muted-foreground font-mono">
                                                {unit.level ? `${t('catalogDetailsPage.tierPrefix', 'Tier')} ${unit.level}` : t('catalogDetailsPage.topTier', 'Core Tier')}
                                            </span>
                                        </div>

                                        <h4 className="text-lg font-serif font-bold text-foreground">
                                            {unit.title || unit.typology}
                                        </h4>

                                        {unit.price !== null && unit.price !== undefined && (
                                            <div className="flex items-baseline gap-2 text-sm font-mono font-bold text-primary">
                                                {unit.hasDiscount && unit.originalPrice && unit.originalPrice > unit.price && (
                                                    <span className="text-xs text-muted-foreground line-through font-normal">
                                                        {formatLocalizedNumber(unit.originalPrice)} {regionalInfo.currency}
                                                    </span>
                                                )}
                                                <span>
                                                    {formatLocalizedNumber(unit.price)} {regionalInfo.currency}
                                                </span>
                                            </div>
                                        )}

                                        {unit.dimensionSpec && (
                                            <div className="text-xs text-muted-foreground font-mono">
                                                {t('catalogDetailsPage.capacityMetric', 'Capacity / Metric:')} <strong className="text-foreground">{unit.dimensionSpec}</strong>
                                            </div>
                                        )}

                                        {unit.rooms && unit.rooms.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 pt-2">
                                                {unit.rooms.map((rm, i) => (
                                                    <span key={i} className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-foreground/80 font-mono">
                                                        {rm}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="pt-4 border-t border-border/30 flex items-center justify-between">
                                        {unit.blueprintUrl ? (
                                            <a
                                                href={unit.blueprintUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) => e.stopPropagation()}
                                                className="inline-flex items-center gap-1.5 text-xs text-secondary font-semibold hover:underline"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                <span>{t('catalogDetailsPage.factsheet', 'Factsheet')}</span>
                                            </a>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">{t('catalogDetailsPage.standardSpecs', 'Standard Specs')}</span>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedVariant(unit);
                                                const el = document.getElementById('inquiry-section');
                                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                                            }}
                                            className="text-xs font-bold text-secondary uppercase tracking-wider hover:underline inline-flex items-center gap-1"
                                        >
                                            {t('catalogDetailsPage.selectAndInquire', 'Select & Inquire')} <ArrowRight className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="py-12 text-center border border-border/40 rounded-2xl p-8 bg-surface-raised">
                        <Box className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
                        <p className="text-xs text-muted-foreground">No specific sub-variants registered for this item.</p>
                    </div>
                )}
            </section>

            {/* 5. Direct Inquiry Section */}
            <section id="inquiry-section" className="py-16 md:py-24 bg-surface-raised border-t border-border/30">
                <div className="max-w-[1200px] mx-auto px-6 sm:px-8 md:px-12">
                    <div className="bg-surface border border-border/40 rounded-3xl p-8 sm:p-12 shadow-xl">
                        <div className="max-w-2xl mx-auto space-y-6">
                            <div className="text-center space-y-2">
                                <span className="text-xs uppercase font-mono tracking-widest text-secondary font-bold">
                                    {t('catalogDetailsPage.directInquiryEyebrow', 'Direct Inquiry')}
                                </span>
                                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-foreground">
                                    {t('catalogDetailsPage.inquireAboutTitle', { name: item.name, defaultValue: `Inquire About ${item.name}` })}
                                </h3>
                                {selectedVariant && (
                                    <p className="text-xs text-secondary font-mono">
                                        {t('catalogDetailsPage.selectedModuleLabel', 'Selected Module:')} <strong>{selectedVariant.title || selectedVariant.typology}</strong>
                                    </p>
                                )}
                                <p className="text-xs text-muted-foreground">
                                    {t('catalogDetailsPage.directInquirySubtitle', 'Connect with our technical advisory team to receive architectural briefs, licensing guidelines, and implementation roadmaps.')}
                                </p>
                            </div>

                            {!isSubmitted ? (
                                <form onSubmit={handleFormSubmit} className="space-y-4 pt-4">
                                    {submitError && (
                                        <div className="p-3 text-xs text-destructive bg-destructive/10 rounded-xl border border-destructive/20">
                                            {submitError}
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                                    {t('contact.name', 'Full Name')} *
                                                </label>
                                            <input
                                                type="text"
                                                required
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                                placeholder="Alex Morgan"
                                            />
                                        </div>
                                        <div>
                                                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                                    {t('contact.email', 'Work Email')} *
                                                </label>
                                            <input
                                                type="email"
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                                placeholder="alex@enterprise.com"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                                {t('contact.phone', 'Phone / WhatsApp')}
                                            </label>
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                            placeholder="+1 (555) 000-0000"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                            {t('catalogDetailsPage.requirementsLabel', 'Requirements / Message')}
                                        </label>
                                        <textarea
                                            rows={4}
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/40"
                                            placeholder={t('catalogDetailsPage.requirementsPlaceholder', 'Please provide details regarding your technical requirements or evaluation timeline...')}
                                        />
                                    </div>

                                    <div className="pt-2 text-center">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="w-full sm:w-auto px-8 py-3.5 bg-secondary text-primary-foreground font-bold text-xs uppercase tracking-wider rounded-xl hover:brightness-110 transition-all shadow-md disabled:opacity-50 cursor-pointer"
                                        >
                                            {isSubmitting ? t('dialogs.appModal.submitting', 'Submitting Request...') : t('catalogDetailsPage.submitInquiryBtn', 'Submit Inquiry')}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="py-8 text-center space-y-4">
                                    <div className="w-12 h-12 rounded-full bg-secondary/20 text-secondary mx-auto flex items-center justify-center">
                                        <CheckCircle2 className="w-6 h-6" />
                                    </div>
                                    <h4 className="text-2xl font-serif font-bold text-foreground">Inquiry Successfully Submitted</h4>
                                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                                        Thank you for reaching out regarding <strong>{item.name}</strong>. Our enterprise architecture specialists have logged your request and will reach out with the relevant documentation.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Topic Keywords & Reviews CTA */}
            <SeoTopicChips
                tags={item.seoKeywords}
                title={t('catalogDetailsPage.keywordsTitle', { name: item.name, defaultValue: `Keywords & Specifications — ${item.name}` })}
                showGoogleReviewCta
            />

            {/* Lightbox Modal */}
            {activeLightboxImage && (
                <div
                    className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={() => setActiveLightboxImage(null)}
                >
                    <button
                        type="button"
                        onClick={() => setActiveLightboxImage(null)}
                        className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                        aria-label={t('common.close', 'Close')}
                    >
                        <X className="w-6 h-6" />
                    </button>
                    <img
                        src={activeLightboxImage}
                        alt="Enlarged specification preview"
                        className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
}
