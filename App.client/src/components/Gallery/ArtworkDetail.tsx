import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { type Artwork } from './ArtworkCard';

// Extending the base Artwork type to include detail-specific fields
export interface ArtworkDetailData extends Artwork {
    dimensions?: string;
    description?: string;
    price?: string;
    status?: 'available' | 'sold' | 'reserved';
}

interface ArtworkDetailProps {
    artwork: ArtworkDetailData;
}

export const ArtworkDetail: React.FC<ArtworkDetailProps> = ({ artwork }) => {
    const { t } = useTranslation();

    return (
        <article className="w-full bg-background min-h-screen pt-24 pb-32 px-6 md:px-12 lg:px-16">
            <div className="max-w-[1440px] mx-auto">

                {/* Back Navigation */}
                <nav className="mb-12">
                    <Link
                        to="/gallery"
                        className="inline-flex items-center gap-2 font-sans text-sm font-medium text-text-caption hover:text-primary transition-colors group"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:-translate-x-1">
                            <path d="m15 18-6-6 6-6" />
                        </svg>
                        {t('artwork.backToGallery', 'Back to Exhibitions')}
                    </Link>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 xl:gap-24 items-start">

                    {/* Left/Top: The Artwork Image */}
                    <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
                        <div className="relative w-full bg-muted rounded overflow-hidden shadow-sm">
                            <img
                                src={artwork.imageUrl}
                                alt={artwork.title}
                                decoding="async"
                                className="w-full h-auto max-h-[80vh] object-contain object-center"
                            />
                        </div>
                    </div>

                    {/* Right/Bottom: The Editorial Details */}
                    <div className="lg:col-span-5 xl:col-span-4 flex flex-col pt-4 sticky top-32">

                        <header className="flex flex-col gap-4 mb-8 border-b border-border pb-8">
                            <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-text-heading leading-tight tracking-tight">
                                {artwork.title}
                            </h1>
                            <div className="flex flex-col gap-1">
                                <h2 className="font-sans text-xl font-medium text-text-body">
                                    {artwork.artist}
                                </h2>
                                <span className="font-sans text-sm text-text-caption">
                                    {artwork.year}
                                </span>
                            </div>
                        </header>

                        <div className="flex flex-col gap-6 mb-12">
                            {/* Meta Information */}
                            <dl className="grid grid-cols-2 gap-y-4 gap-x-8 font-sans text-sm">
                                <div className="flex flex-col gap-1">
                                    <dt className="text-text-caption uppercase tracking-[0.1em] text-xs font-semibold">{t('artwork.medium', 'Medium')}</dt>
                                    <dd className="text-text-body">{artwork.medium}</dd>
                                </div>
                                {artwork.dimensions && (
                                    <div className="flex flex-col gap-1">
                                        <dt className="text-text-caption uppercase tracking-[0.1em] text-xs font-semibold">{t('artwork.dimensions', 'Dimensions')}</dt>
                                        <dd className="text-text-body">{artwork.dimensions}</dd>
                                    </div>
                                )}
                                {artwork.status && (
                                    <div className="flex flex-col gap-1">
                                        <dt className="text-text-caption uppercase tracking-[0.1em] text-xs font-semibold">{t('artwork.status', 'Status')}</dt>
                                        <dd className="text-text-body capitalize">
                                            {artwork.status === 'sold' ? (
                                                <span className="text-text-caption italic">{t('artwork.sold', 'Acquired')}</span>
                                            ) : (
                                                <span className="text-primary">{artwork.status}</span>
                                            )}
                                        </dd>
                                    </div>
                                )}
                            </dl>

                            {/* Curatorial Description */}
                            {artwork.description && (
                                <div className="prose prose-sm prose-p:text-text-body prose-p:leading-relaxed font-sans">
                                    <p>{artwork.description}</p>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col gap-4">
                            <button
                                className="w-full bg-primary text-primary-foreground font-sans font-semibold text-sm h-12 rounded hover:bg-primary-hover transition-colors shadow-sm active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none"
                                disabled={artwork.status === 'sold'}
                            >
                                {artwork.status === 'sold'
                                    ? t('artwork.unavailable', 'Currently Unavailable')
                                    : t('artwork.inquire', 'Inquire About This Work')}
                            </button>

                            <button className="w-full bg-transparent border border-border text-text-heading font-sans font-medium text-sm h-12 rounded hover:border-primary hover:bg-state-hover transition-colors active:scale-[0.99]">
                                {t('artwork.viewInRoom', 'View in Room')}
                            </button>
                        </div>

                    </div>
                </div>
            </div>
        </article>
    );
};