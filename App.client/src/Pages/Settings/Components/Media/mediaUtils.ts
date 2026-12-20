import type { MediaAsset } from '@/types/media.types';

export const isStatusProcessing = (status: unknown) =>
    status === 'Processing' || status === '0' || (status as unknown) === 0;

export const isStatusFailed = (status: unknown) =>
    status === 'Failed' || status === '2' || (status as unknown) === 2;

export function getMediaKind(asset: MediaAsset): 'image' | 'video' | 'pdf' | 'url' | 'unknown' {
    const { contentType, path, isExternal } = asset;

    if (contentType?.startsWith('image/')) return 'image';
    if (contentType?.startsWith('video/')) return 'video';
    if (contentType === 'application/pdf') return 'pdf';

    if (path) {
        const cleanPath = path.split('?')[0];
        const ext = cleanPath.split('.').pop()?.toLowerCase() || '';

        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'image';
        if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) return 'video';
        if (ext === 'pdf') return 'pdf';
    }

    if (isExternal) return 'image';

    return 'unknown';
}

export function getMediaSrc(asset: MediaAsset): string {
    return asset.isExternal ? asset.path : `/api/media/${asset.id}/stream`;
}

export function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
