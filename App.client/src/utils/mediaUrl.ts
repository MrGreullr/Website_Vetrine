const STREAM_REGEX = /^(\/api\/media\/[0-9a-f-]+\/stream)(\?.*)?$/i;

/**
 * Appends ?w=<width> to internal /api/media/{id}/stream URLs for responsive ImageSharp resizing.
 */
export function getResponsiveMediaUrl(url?: string | null, width?: number): string {
    if (!url) return '';
    if (!width) return url;
    const match = url.match(STREAM_REGEX);
    if (!match) return url;
    const base = match[1];
    const query = match[2] || '';
    if (query.includes('w=')) return url;
    return `${base}${query ? `${query}&` : '?'}w=${width}`;
}

/**
 * Generates responsive srcset entries for internal /api/media/{id}/stream URLs.
 */
export function getResponsiveSrcSet(url?: string | null): string | undefined {
    if (!url) return undefined;
    const match = url.match(STREAM_REGEX);
    if (!match) return undefined;
    const base = match[1];
    return `${base}?w=360 360w, ${base}?w=640 640w, ${base}?w=960 960w, ${base}?w=1440 1440w`;
}
