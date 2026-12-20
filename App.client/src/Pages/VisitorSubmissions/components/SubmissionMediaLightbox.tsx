import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
    X, Download, Loader2, ZoomIn, ZoomOut, RotateCw, AlertCircle, Paperclip 
} from 'lucide-react';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';

interface SubmissionMediaLightboxProps {
    asset: { id: string; fileName: string } | null;
    onClose: () => void;
    onDownload: (id: string, fileName: string) => void;
}

export const SubmissionMediaLightbox: React.FC<SubmissionMediaLightboxProps> = ({
    asset,
    onClose,
    onDownload,
}) => {
    const { t } = useTranslation();
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [zoomLevel, setZoomLevel] = useState<number>(1);
    const [rotation, setRotation] = useState<number>(0);

    // Automatically revoke object URL when previewUrl changes or component unmounts
    useEffect(() => {
        return () => {
            if (previewUrl) {
                window.URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const [prevAssetId, setPrevAssetId] = useState<string | null>(null);
    if (asset?.id !== prevAssetId) {
        setPrevAssetId(asset?.id ?? null);
        setZoomLevel(1);
        setRotation(0);
        setIsLoading(Boolean(asset));
        setPreviewError(null);
        setPreviewUrl(null);
    }

    // Fetch media preview
    useEffect(() => {
        if (!asset) return;

        let isSubscribed = true;

        visitorSubmissionService.downloadMedia(asset.id)
            .then(({ data, contentType }) => {
                if (!isSubscribed) return;
                const blob = new Blob([data], { type: contentType });
                const url = window.URL.createObjectURL(blob);
                setPreviewUrl(url);
            })
            .catch((err) => {
                if (!isSubscribed) return;
                console.error('Failed to load media preview:', err);
                setPreviewError(t('dialogs.submissionDetail.previewError', 'Impossible de charger l\'aperçu du fichier.'));
            })
            .finally(() => {
                if (isSubscribed) {
                    setIsLoading(false);
                }
            });

        return () => {
            isSubscribed = false;
        };
    }, [asset, t]);

    if (!asset) return null;

    const isImage = Boolean(asset.fileName.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif)$/));
    const isPdf = Boolean(asset.fileName.toLowerCase().match(/\.pdf$/));

    return (
        <div 
            className="fixed inset-0 z-[200] bg-black/95 flex flex-col justify-between p-4 sm:p-6 backdrop-blur-md animate-fade-in"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center justify-between z-10 bg-surface-raised/90 backdrop-blur-md px-4 py-3 rounded-xl border border-border-subtle shadow-xl">
                <span className="text-text-heading text-xs font-bold truncate max-w-md">
                    {asset.fileName}
                </span>

                <div className="flex items-center gap-2">
                    {isImage && (
                        <>
                            <button
                                type="button"
                                onClick={() => setZoomLevel(prev => Math.min(prev + 0.5, 4))}
                                className="p-2 bg-surface hover:bg-state-hover text-text-heading border border-border-subtle rounded-lg transition-colors cursor-pointer"
                                title={t('dialogs.submissionDetail.zoomIn', 'Zoom avant (+)')}
                            >
                                <ZoomIn className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setZoomLevel(prev => Math.max(prev - 0.5, 0.5))}
                                className="p-2 bg-surface hover:bg-state-hover text-text-heading border border-border-subtle rounded-lg transition-colors cursor-pointer"
                                title={t('dialogs.submissionDetail.zoomOut', 'Zoom arrière (-)')}
                            >
                                <ZoomOut className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setRotation(prev => (prev + 90) % 360)}
                                className="p-2 bg-surface hover:bg-state-hover text-text-heading border border-border-subtle rounded-lg transition-colors cursor-pointer"
                                title={t('dialogs.submissionDetail.rotate', 'Pivoter (90°)')}
                            >
                                <RotateCw className="w-4 h-4" />
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        onClick={() => onDownload(asset.id, asset.fileName)}
                        className="p-2 bg-surface hover:bg-state-hover text-text-heading border border-border-subtle rounded-lg transition-colors cursor-pointer"
                        title={t('dialogs.submissionDetail.download', 'Télécharger')}
                    >
                        <Download className="w-4 h-4" />
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 bg-red-500/80 hover:bg-red-600 text-white rounded-lg transition-colors ml-2 cursor-pointer"
                        title={t('dialogs.submissionDetail.closePreview', 'Fermer la prévisualisation')}
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="w-full h-full flex items-center justify-center overflow-auto custom-scrollbar my-4">
                {isLoading ? (
                    <div className="flex flex-col items-center gap-3 text-white">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <span className="text-xs font-medium">{t('dialogs.submissionDetail.loadingPreview', 'Chargement sécurisé du média...')}</span>
                    </div>
                ) : previewError ? (
                    <div className="text-center text-text-heading p-8 bg-surface-raised rounded-2xl border border-border-subtle max-w-md">
                        <AlertCircle className="w-12 h-12 mx-auto mb-3 text-destructive" />
                        <p className="text-sm font-medium mb-4">{previewError}</p>
                        <button
                            type="button"
                            onClick={() => onDownload(asset.id, asset.fileName)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase rounded-lg hover:bg-primary/90 transition-colors cursor-pointer"
                        >
                            <Download className="w-4 h-4" /> {t('dialogs.submissionDetail.downloadDirect', 'Télécharger directement')}
                        </button>
                    </div>
                ) : previewUrl && isImage ? (
                    <img
                        src={previewUrl}
                        alt={asset.fileName}
                        style={{
                            transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                            transformOrigin: 'center',
                        }}
                        className="max-w-full max-h-[80vh] object-contain transition-transform duration-200 ease-out cursor-grab active:cursor-grabbing"
                    />
                ) : previewUrl && isPdf ? (
                    <iframe
                        src={previewUrl}
                        className="w-full max-w-5xl h-[80vh] bg-white rounded-xl shadow-2xl border border-border-subtle"
                        title={asset.fileName}
                    />
                ) : (
                    <div className="text-center text-text-heading p-8 bg-surface-raised rounded-2xl border border-border-subtle max-w-md">
                        <Paperclip className="w-12 h-12 mx-auto mb-3 text-primary" />
                        <p className="text-sm font-medium mb-4">{t('dialogs.submissionDetail.noPreviewAvailable', 'Aperçu direct non disponible pour ce format de fichier.')}</p>
                        <button
                            type="button"
                            onClick={() => onDownload(asset.id, asset.fileName)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase rounded-lg hover:bg-primary/90 transition-colors cursor-pointer"
                        >
                            <Download className="w-4 h-4" /> {t('dialogs.submissionDetail.downloadFile', 'Télécharger le fichier')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
