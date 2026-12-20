import React from 'react';
// import { useTranslation } from 'react-i18next';

export interface Artwork {
    id: string;
    title: string;
    artist: string;
    year: string;
    medium: string;
    imageUrl: string;
}

interface ArtworkCardProps {
    artwork: Artwork;
}

export const ArtworkCard: React.FC<ArtworkCardProps> = ({ artwork }) => {
    // const { t } = useTranslation();

    return (
        <article className="group cursor-pointer flex flex-col gap-4">
            {/* Image Container */}
            <div className="relative overflow-hidden rounded bg-muted aspect-[3/4] w-full transition-shadow duration-500 group-hover:shadow-md">
                <img
                    src={artwork.imageUrl}
                    alt={artwork.title}
                    loading="lazy"
                    decoding="async"
                    className="object-cover w-full h-full transition-transform duration-700 ease-out group-hover:scale-105"
                />

                {/* Subtle Overlay on Hover */}
                <div className="absolute inset-0 bg-primary/0 transition-colors duration-500 group-hover:bg-primary/5" />
            </div>

            {/* Artwork Details */}
            <div className="flex flex-col gap-1 px-1">
                <div className="flex justify-between items-start gap-4">
                    <h3 className="font-heading text-xl font-semibold text-text-heading leading-tight">
                        {artwork.title}
                    </h3>
                    <span className="font-sans text-xs text-text-caption shrink-0 mt-1">
                        {artwork.year}
                    </span>
                </div>

                <p className="font-sans text-sm font-medium text-text-body">
                    {artwork.artist}
                </p>

                <p className="font-sans text-xs text-text-caption uppercase tracking-[0.05em] mt-2">
                    {artwork.medium}
                </p>
            </div>
        </article>
    );
};