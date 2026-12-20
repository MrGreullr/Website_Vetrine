import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { UploadCloud, File, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import type { MediaAsset } from '@/types/media.types';

export interface BatchMediaUploadDropzoneProps {
    moduleContext?: string;
    onUploadComplete?: (assets: MediaAsset[]) => void;
    maxConcurrent?: number;
    acceptedFileTypes?: string;
}

interface UploadQueueItem {
    id: string;
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'completed' | 'failed';
    error?: string;
    result?: MediaAsset;
}

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf'];

export const BatchMediaUploadDropzone: React.FC<BatchMediaUploadDropzoneProps> = ({
    moduleContext = 'General',
    onUploadComplete,
    maxConcurrent = 3,
    acceptedFileTypes = 'image/*,application/pdf'
}) => {
    const { t } = useTranslation();
    const [queue, setQueue] = useState<UploadQueueItem[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const uploadFile = useCallback(async (item: UploadQueueItem) => {
        setQueue((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, status: 'uploading', progress: 10 } : i))
        );

        try {
            const result = await MediaService.uploadSingle(item.file, moduleContext);

            setQueue((prev) =>
                prev.map((i) =>
                    i.id === item.id ? { ...i, status: 'completed' as const, progress: 100, result } : i
                )
            );

            if (result && onUploadComplete) {
                onUploadComplete([result]);
            }

            // Auto-clear successful uploads after 2 seconds to keep the dropzone UI clean
            setTimeout(() => {
                setQueue((prev) => prev.filter((i) => i.id !== item.id));
            }, 2000);

        } catch (err: unknown) {
            console.error(`[Upload Debug] Failed to upload ${item.file.name}:`, err);

            let message: string;
            let debugInfo = '';

            if (typeof err === 'object' && err !== null && 'response' in err) {
                const axiosErr = err as { response?: { status?: number; data?: Record<string, unknown> | string } };
                const data = axiosErr.response?.data;

                if (typeof data === 'object' && data !== null) {
                    const msg = data.message ?? data.title;
                    message = typeof msg === 'string' ? msg : t('common.error', 'Server error');
                    debugInfo = JSON.stringify(data);
                } else if (typeof data === 'string') {
                    message = t('common.error', 'Server error');
                    debugInfo = data;
                } else {
                    message = t('common.error', 'Server error');
                }
            } else if (typeof err === 'object' && err !== null && 'request' in err) {
                message = t('common.networkError', 'Network error or timeout.');
                debugInfo = '';
            } else if (err instanceof Error) {
                message = err.message;
            } else {
                message = t('common.error', 'An unexpected error occurred.');
            }

            const fullErrorDetails = debugInfo ? `${message} (${debugInfo})` : message;

            setQueue((prev) =>
                prev.map((i) =>
                    i.id === item.id ? { ...i, status: 'failed' as const, error: fullErrorDetails } : i
                )
            );
        }
    }, [moduleContext, onUploadComplete, t]);

    useEffect(() => {
        const activeUploads = queue.filter((item) => item.status === 'uploading').length;
        const pendingItems = queue.filter((item) => item.status === 'pending');

        if (activeUploads < maxConcurrent && pendingItems.length > 0) {
            const itemsToStart = pendingItems.slice(0, maxConcurrent - activeUploads);
            itemsToStart.forEach((item) => {
                uploadFile(item);
            });
        }
    }, [queue, maxConcurrent, uploadFile]);

    const handleFilesAdded = (files: FileList | File[]) => {
        const fileList = Array.from(files);
        if (fileList.length === 0) return;

        const newItems: UploadQueueItem[] = fileList.map((file) => {
            const ext = '.' + file.name.split('.').pop()?.toLowerCase();
            let validationError: string | undefined;

            if (file.size > MAX_FILE_SIZE_BYTES) {
                validationError = t('media.dialog.fileTooLarge', 'File exceeds maximum allowed size (50 MB).');
            } else if (!ALLOWED_EXTENSIONS.includes(ext)) {
                validationError = t('media.dialog.unsupportedFormat', 'Unsupported format ({{ext}}). Allowed: JPG, PNG, WEBP, GIF, PDF.', { ext });
            }

            return {
                id: Math.random().toString(36).substring(2, 9),
                file,
                progress: 0,
                status: validationError ? ('failed' as const) : ('pending' as const),
                error: validationError,
            };
        });

        setQueue((prev) => [...prev, ...newItems]);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files) {
            handleFilesAdded(e.dataTransfer.files);
        }
    };

    const removeItem = (id: string) => {
        setQueue((prev) => prev.filter((item) => item.id !== id));
    };

    return (
        <div className="space-y-4">
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${isDragging
                    ? 'border-primary bg-primary/5 scale-[0.99]'
                    : 'border-border-subtle hover:border-primary/50 bg-surface-inset'
                    }`}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={acceptedFileTypes}
                    className="hidden"
                    onChange={(e) => e.target.files && handleFilesAdded(e.target.files)}
                />
                <UploadCloud className="w-12 h-12 text-primary mx-auto mb-3 opacity-80" />
                <p className="text-sm font-bold text-text-heading">
                    {t('media.dialog.dropzoneTitle', 'Click to upload or drag & drop files here')}
                </p>
                <p className="text-xs text-text-caption mt-1">
                    {t('media.dialog.dropzoneSubtitle', 'Images (JPG, PNG, WEBP, GIF) or PDF up to 50 MB. Images are automatically optimized to WebP.')}
                </p>
            </div>

            {queue.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                    {queue.map((item) => (
                        <div
                            key={item.id}
                            className={`p-3 bg-surface rounded-xl border flex flex-col gap-2 text-xs transition-colors ${item.status === 'failed' ? 'border-destructive/50 bg-destructive/5' : 'border-border-subtle'
                                }`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <File className={`w-4 h-4 shrink-0 ${item.status === 'failed' ? 'text-destructive' : 'text-text-caption'}`} />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium text-text-heading truncate">
                                            {item.file.name}
                                        </p>
                                        <p className="text-[10px] text-text-caption">
                                            {(item.file.size / 1024 / 1024).toFixed(2)} MB
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                    {item.status === 'uploading' && (
                                        <div className="flex items-center gap-2 text-primary font-bold">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>{t('media.dialog.uploading', 'Uploading...')}</span>
                                        </div>
                                    )}
                                    {item.status === 'completed' && (
                                        <div className="flex items-center gap-1.5 text-success font-bold">
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span>{t('media.dialog.uploaded', 'Uploaded')}</span>
                                        </div>
                                    )}
                                    {item.status === 'failed' && (
                                        <div className="flex items-center gap-1.5 text-destructive font-bold">
                                            <AlertCircle className="w-4 h-4" />
                                            <span>{t('mediaBackoffice.status.failed', 'Failed')}</span>
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            removeItem(item.id);
                                        }}
                                        className="p-1 hover:bg-state-hover rounded text-text-caption hover:text-text-heading transition-colors"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            {item.status === 'failed' && item.error && (
                                <div className="mt-1 p-2 bg-background/50 rounded border border-destructive/20 text-[10px] text-destructive font-mono break-all">
                                    {item.error}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
