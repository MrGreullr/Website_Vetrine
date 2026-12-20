import { useState, type ImgHTMLAttributes } from 'react';
import { ImageOff } from 'lucide-react';
import { getResponsiveMediaUrl, getResponsiveSrcSet } from '@/utils/mediaUrl';

export interface LazyImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
    src?: string | null;
    alt: string;
    fallbackSrc?: string;
    containerClassName?: string;
    imgClassName?: string;
    aspectRatio?: string; // e.g. "aspect-[16/10]", "aspect-square", etc.
    priority?: boolean;
    showSkeleton?: boolean;
    responsiveWidth?: number;
    sizes?: string;
    onLoadSuccess?: () => void;
}

export function LazyImage({
    src,
    alt,
    fallbackSrc = '/hero-residence-placeholder.webp',
    containerClassName = '',
    imgClassName = '',
    aspectRatio = '',
    priority = false,
    showSkeleton = true,
    responsiveWidth = 800,
    sizes = '(max-width: 768px) 100vw, 50vw',
    onLoadSuccess,
    className,
    ...rest
}: LazyImageProps) {
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [retryCount, setRetryCount] = useState(0);

    const activeSrc = hasError ? fallbackSrc : (src || fallbackSrc);

    const handleLoad = () => {
        setIsLoaded(true);
        setHasError(false);
        onLoadSuccess?.();
    };

    const handleError = () => {
        if (!hasError && activeSrc !== fallbackSrc) {
            setHasError(true);
            setIsLoaded(false);
        } else {
            setIsLoaded(true);
        }
    };

    const handleRetry = (e: React.MouseEvent) => {
        e.stopPropagation();
        setHasError(false);
        setIsLoaded(false);
        setRetryCount(prev => prev + 1);
    };

    return (
        <div
            className={`relative overflow-hidden bg-muted/40 ${aspectRatio} ${containerClassName} ${className || ''}`}
        >
            {/* Shimmer Skeleton during load */}
            {showSkeleton && !isLoaded && (
                <div 
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-muted/30 via-muted/70 to-muted/30 animate-pulse z-0" 
                />
            )}

            {/* Main Image with Progressive Fade-in */}
            {activeSrc && (
                <img
                    key={`${activeSrc}-${retryCount}`}
                    src={getResponsiveMediaUrl(activeSrc, responsiveWidth)}
                    srcSet={getResponsiveSrcSet(activeSrc)}
                    sizes={getResponsiveSrcSet(activeSrc) ? sizes : undefined}
                    alt={alt}
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={priority ? 'high' : 'auto'}
                    onLoad={handleLoad}
                    onError={handleError}
                    className={`w-full h-full object-cover transition-opacity duration-500 ease-out z-10 ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                    } ${imgClassName}`}
                    {...rest}
                />
            )}

            {/* Error Fallback Indicator if both primary and fallback failed */}
            {hasError && activeSrc === fallbackSrc && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-muted/80 text-text-caption z-20">
                    <ImageOff className="w-8 h-8 mb-2 opacity-50 text-secondary" />
                    <span className="text-xs text-center font-medium">Image non disponible</span>
                    <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-2 text-[11px] text-secondary hover:underline underline-offset-4"
                    >
                        Réessayer
                    </button>
                </div>
            )}
        </div>
    );
}

export default LazyImage;
