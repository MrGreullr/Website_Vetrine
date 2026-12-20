import React from 'react';
import { useTranslation } from 'react-i18next';
import { 
    Loader2, 
    AlertCircle, 
    Play, 
    FileText, 
    Archive, 
    RotateCcw, 
    Trash2,
    Image as ImageIcon
} from 'lucide-react';
import type { MediaAsset } from '@/types/media.types';
import { 
    getMediaKind, 
    getMediaSrc, 
    formatBytes, 
    isStatusProcessing, 
    isStatusFailed 
} from './mediaUtils';

interface MediaCardProps {
    asset: MediaAsset;
    viewMode: 'library' | 'archive';
    restoringId: string | null;
    onSelect: (asset: MediaAsset) => void;
    onArchive: (asset: MediaAsset) => void;
    onRestore: (asset: MediaAsset) => void;
    onDestroy: (asset: MediaAsset) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
    asset,
    viewMode,
    restoringId,
    onSelect,
    onArchive,
    onRestore,
    onDestroy
}) => {
    const { t } = useTranslation();
    const [imgError, setImgError] = React.useState(false);
    const kind = getMediaKind(asset);
    const src = getMediaSrc(asset);
    const isReady = !isStatusProcessing(asset.status) && !isStatusFailed(asset.status);
    const isArchived = !asset.isActive || viewMode === 'archive';

    return (
        <div
            className={`group relative aspect-square rounded-xl border border-border-subtle bg-surface-inset overflow-hidden transition-all shadow-sm ${
                isReady ? 'cursor-pointer hover:border-primary' : ''
            } ${isArchived ? 'opacity-85 hover:opacity-100' : ''}`}
            onClick={() => {
                if (isReady) onSelect(asset);
            }}
        >
            {isStatusProcessing(asset.status) ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-surface-sunken text-primary">
                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                    <span className="text-[10px] font-medium uppercase tracking-wider">{t('mediaBackoffice.status.processing', 'Processing')}</span>
                </div>
            ) : isStatusFailed(asset.status) ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-surface-sunken text-destructive p-3 text-center">
                    <AlertCircle className="w-8 h-8 mb-2" />
                    <span className="text-[10px] font-bold uppercase">{t('mediaBackoffice.status.failed', 'Failed')}</span>
                    {asset.processingError && (
                        <span className="text-[9px] mt-1 opacity-80 line-clamp-2" title={asset.processingError}>
                            {asset.processingError}
                        </span>
                    )}
                </div>
            ) : kind === 'image' ? (
                imgError ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-surface-sunken p-2 text-center">
                        <ImageIcon className="w-8 h-8 text-text-caption mb-2 opacity-50" />
                        <span className="text-[10px] text-text-caption font-medium">{t('mediaBackoffice.status.unavailable', 'Unavailable')}</span>
                    </div>
                ) : (
                    <img
                        src={src}
                        alt={asset.originalFileName}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                        onError={() => setImgError(true)}
                    />
                )
            ) : kind === 'video' ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-surface-sunken">
                    <Play className="w-8 h-8 text-text-caption mb-2" />
                    <span className="text-[10px] text-text-caption text-center px-2 truncate w-full">
                        {asset.originalFileName}
                    </span>
                </div>
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-surface-sunken p-2">
                    <FileText className="w-8 h-8 text-text-caption mb-2" />
                    <span className="text-[10px] text-text-caption text-center line-clamp-2 break-all">
                        {asset.originalFileName}
                    </span>
                </div>
            )}

            {/* Overlay with Actions */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3 pointer-events-none">
                <p className="text-white text-xs font-bold truncate mb-1 drop-shadow pointer-events-auto">
                    {asset.originalFileName}
                </p>
                <div className="flex items-center justify-between pointer-events-auto">
                    <span className="text-white/80 text-[10px]">
                        {asset.isExternal ? t('mediaBackoffice.status.external', 'External') : formatBytes(asset.sizeBytes ?? 0)}
                    </span>

                    {/* Action buttons on card hover */}
                    <div className="flex items-center gap-1.5">
                        {viewMode === 'library' ? (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onArchive(asset);
                                }}
                                className="text-white/80 hover:text-amber-400 transition-colors p-1 rounded hover:bg-white/10"
                                title={t('mediaBackoffice.modals.confirmArchive')}
                            >
                                <Archive className="w-3.5 h-3.5" />
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRestore(asset);
                                    }}
                                    disabled={restoringId === asset.id}
                                    className="text-white/80 hover:text-emerald-400 transition-colors p-1 rounded hover:bg-white/10"
                                    title={t('archives.card.restoreBtn')}
                                >
                                    {restoringId === asset.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDestroy(asset);
                                    }}
                                    className="text-white/80 hover:text-destructive transition-colors p-1 rounded hover:bg-white/10"
                                    title={t('mediaBackoffice.modals.confirmDestroy')}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Status Tags */}
            {asset.isExternal && (
                <div className="absolute top-2 start-2 bg-primary/90 text-primary-foreground text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shadow-sm">
                    URL
                </div>
            )}
            {isArchived && (
                <div className="absolute top-2 end-2 bg-amber-500/90 text-white text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shadow-sm">
                    {t('mediaBackoffice.status.archived', 'Archived')}
                </div>
            )}
        </div>
    );
};
