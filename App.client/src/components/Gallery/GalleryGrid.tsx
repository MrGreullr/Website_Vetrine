import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Artwork } from './ArtworkCard';
import { ArtworkCard } from './ArtworkCard';

interface GalleryGridProps {
    artworks: Artwork[];
    title?: string;
    description?: string;
}

export const GalleryGrid: React.FC<GalleryGridProps> = ({
    artworks,
    title,
    description
}) => {
    const { t } = useTranslation();

    return (
        <section className="w-full bg-background py-16 md:py-24 px-6 md:px-12 lg:px-16">
            <div className="max-w-[1440px] mx-auto">

                {/* Section Header */}
                {(title || description) && (
                    <header className="mb-16 md:mb-24 flex flex-col gap-6 max-w-2xl">
                        {title && (
                            <h2 className="font-heading text-4xl md:text-5xl font-bold text-text-heading tracking-tight">
                                {title}
                            </h2>
                        )}
                        {description && (
                            <p className="font-sans text-lg text-text-body leading-relaxed">
                                {description}
                            </p>
                        )}
                    </header>
                )}

                {/* Grid Layout */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16">
                    {artworks.map((artwork) => (
                        <ArtworkCard key={artwork.id} artwork={artwork} />
                    ))}
                </div>

                {/* Empty State */}
                {artworks.length === 0 && (
                    <div className="w-full py-24 flex flex-col items-center justify-center text-center border border-dashed border-border rounded">
                        <span className="font-heading italic text-2xl text-text-muted mb-2">
                            {t('gallery.emptyTitle', 'The gallery is currently empty')}
                        </span>
                        <p className="font-sans text-text-caption">
                            {t('gallery.emptyDesc', 'Check back soon for new curated collections.')}
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
};