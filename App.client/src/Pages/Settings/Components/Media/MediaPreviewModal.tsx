import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, X, Archive, RotateCcw, Trash2, Loader2, Globe } from 'lucide-react';
import type { MediaAsset } from '@/types/media.types';
import { getMediaKind, getMediaSrc, formatBytes } from './mediaUtils';

interface MediaPreviewModalProps {
    asset: MediaAsset | null;
    viewMode: 'library' | 'archive';
    restoringId: string | null;
    onClose: () => void;
    onArchive: (asset: MediaAsset) => void;
    onRestore: (asset: MediaAsset) => void;
    onDestroy: (asset: MediaAsset) => void;
}

function MediaViewer({ asset }: { asset: MediaAsset }) {
    const { t } = useTranslation();
    const kind = getMediaKind(asset);
    const src = getMediaSrc(asset);

    if (kind === 'image') {
        return (
            <img
                src={src}
                alt={asset.originalFileName}
                className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
        );
    }

    if (kind === 'video') {
        return (
            <video
                src={src}
                controls
                className="max-w-full max-h-[85vh] rounded-lg"
                preload="metadata"
            >
                {t('mediaBackoffice.modals.videoUnsupported', 'Your browser does not support video playback.')}
            </video>
        );
    }

    if (kind === 'pdf') {
        return (
            <iframe
                src={src}
                title={asset.originalFileName}
                className="w-full h-[85vh] rounded-lg bg-white"
            />
        );
    }

    return (
        <div className="text-center text-white/60 py-12 px-6">
            <Globe className="w-16 h-16 mx-auto mb-4 opacity-40" />
            <p className="text-sm font-medium mb-2">{t('mediaBackoffice.status.external', 'External Resource')}</p>
            <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary text-xs underline break-all"
            >
                {src}
            </a>
        </div>
    );
}

export const MediaPreviewModal: React.FC<MediaPreviewModalProps> = ({
    asset,
    viewMode,
    restoringId,
    onClose,
    onArchive,
    onRestore,
    onDestroy
}) => {
    const { t } = useTranslation();
    if (!asset) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
        >
            <div
                className="relative max-w-6xl max-h-[95vh] w-full bg-surface-raised rounded-2xl overflow-hidden shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-4 border-b border-border-subtle shrink-0">
                    <div className="min-w-0 flex items-center gap-3">
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="font-bold text-text-heading text-sm truncate">{asset.originalFileName}</h4>
                                {(!asset.isActive || viewMode === 'archive') && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                        {t('mediaBackoffice.status.archived', 'Archived')}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-text-caption mt-0.5">
                                {asset.isExternal ? asset.path : formatBytes(asset.sizeBytes ?? 0)} • {asset.contentType || t('common.unknown', 'Unknown')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <a
                            href={getMediaSrc(asset)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg hover:bg-state-hover text-text-caption hover:text-text-heading transition-colors"
                            title={t('common.openInNewTab', 'Open in new tab')}
                        >
                            <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-state-hover text-text-caption hover:text-text-heading transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 bg-black flex items-center justify-center overflow-auto p-4">
                    <MediaViewer asset={asset} />
                </div>

                <div className="p-4 border-t border-border-subtle bg-surface-sunken/30 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4 text-xs text-text-caption overflow-hidden">
                        <span className="font-mono truncate">{asset.id}</span>
                        <span className="shrink-0">{asset.moduleContext}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        {asset.isActive && viewMode === 'library' ? (
                            <button
                                type="button"
                                onClick={() => onArchive(asset)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-600 hover:bg-amber-500/10 dark:text-amber-400 transition-colors shrink-0"
                            >
                                <Archive className="w-3.5 h-3.5" />
                                {t('mediaBackoffice.modals.confirmArchive')}
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => onRestore(asset)}
                                    disabled={restoringId === asset.id}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400 transition-colors shrink-0"
                                >
                                    {restoringId === asset.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    )}
                                    {t('archives.card.restoreBtn')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDestroy(asset)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    {t('mediaBackoffice.modals.confirmDestroy')}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
