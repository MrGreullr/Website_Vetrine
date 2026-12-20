/**
 * Centralized utility for generating media stream URLs.
 * Use this instead of hardcoding `/api/media/${id}/stream` throughout the app.
 */
export function getMediaStreamUrl(mediaAssetId?: string | null): string | null {
    if (!mediaAssetId) return null;
    return `/api/media/${mediaAssetId}/stream`;
}
