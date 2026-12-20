import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import type { MediaAsset } from '@/types/media.types';

export const isStatusProcessing = (status: unknown): boolean =>
    status === 'Processing' || status === '0' || (status as unknown) === 0;

export const isStatusFailed = (status: unknown): boolean =>
    status === 'Failed' || status === '2' || (status as unknown) === 2;

export const isStatusReady = (status: unknown): boolean =>
    status === 'Ready' || status === '1' || (status as unknown) === 1;

export interface AssetGridItemProps {
    asset: MediaAsset;
    isSelected: boolean;
    onClick: () => void;
}

export const AssetGridItem: React.FC<AssetGridItemProps> = ({ asset, isSelected, onClick }) => {
    const { t } = useTranslation();
    const isReady = isStatusReady(asset.status);
    const isProcessing = isStatusProcessing(asset.status);
    const isFailed = isStatusFailed(asset.status);
    const isImage = asset.contentType?.startsWith('image/') || asset.isExternal;
    const displayUrl = asset.isExternal ? asset.path : `/api/media/${asset.id}/stream`;

    return (
        <div
            onClick={onClick}
            className={`group relative aspect-square rounded-xl border-2 overflow-hidden transition-all select-none ${
                !isReady ? 'cursor-not-allowed opacity-90' : 'cursor-pointer hover:shadow-md'
            } ${
                isSelected
                    ? 'border-primary shadow-sm ring-2 ring-primary/20 ring-offset-2 ring-offset-surface'
                    : 'border-border-subtle hover:border-border-strong'
            }`}
        >
            {isProcessing ? (
                <div className="w-full h-full bg-surface-inset flex flex-col items-center justify-center p-3 text-primary text-center">
                    <Loader2 className="w-6 h-6 animate-spin mb-2" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{t('mediaBackoffice.status.processing', 'Processing...')}</span>
                </div>
            ) : isFailed ? (
                <div className="w-full h-full bg-surface-inset flex flex-col items-center justify-center p-3 text-destructive text-center">
                    <AlertCircle className="w-6 h-6 mb-2" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{t('mediaBackoffice.status.failed', 'Failed')}</span>
                    <span className="text-[9px] text-destructive/80 mt-1 line-clamp-2 px-1">
                        {asset.processingError || t('common.error', 'Processing error')}
                    </span>
                </div>
            ) : isImage ? (
                <img
                    src={displayUrl}
                    alt={asset.originalFileName}
                    className="w-full h-full object-cover bg-surface-inset"
                    loading="lazy"
                />
            ) : (
                <div className="w-full h-full bg-surface-inset flex items-center justify-center p-4 text-center break-words text-xs font-medium text-text-caption">
                    {asset.originalFileName}
                </div>
            )}

            {isSelected && (
                <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1 shadow-md">
                    <CheckCircle2 className="w-4 h-4" />
                </div>
            )}

            <div className={`absolute inset-x-0 bottom-0 bg-background/90 backdrop-blur-sm p-2 text-[10px] truncate text-text-heading transition-opacity ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}>
                {asset.originalFileName}
            </div>
        </div>
    );
};
