import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as LinkIcon, Loader2, AlertCircle } from 'lucide-react';
import { MediaService } from '@/features/media/media.service';
import type { MediaAsset } from '@/types/media.types';

export interface AddExternalMediaLinkProps {
    moduleContext?: string;
    onUploadComplete?: (assets: MediaAsset[]) => void;
    onLinkAdded?: (asset: MediaAsset) => void;
}

export const AddExternalMediaLink: React.FC<AddExternalMediaLinkProps> = ({
    moduleContext = 'General',
    onUploadComplete,
    onLinkAdded
}) => {
    const { t } = useTranslation();
    const [externalUrl, setExternalUrl] = useState('');
    const [isLinking, setIsLinking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAddLink = async () => {
        if (!externalUrl.trim()) return;
        setIsLinking(true);
        setError(null);

        let asset: MediaAsset;

        try {
            asset = await MediaService.addExternalLink(externalUrl.trim(), moduleContext);
        } catch (err: unknown) {
            let message = t('media.dialog.externalUrlError', 'Unable to add external URL. Please verify it is a valid public HTTP/HTTPS URL.');
            if (err && typeof err === 'object' && 'response' in err) {
                const errWithResponse = err as { response?: { data?: { message?: string } } };
                message = errWithResponse.response?.data?.message ?? message;
            }
            setError(message);
            setIsLinking(false);
            return;
        }

        setExternalUrl('');
        setIsLinking(false);

        if (onUploadComplete) {
            onUploadComplete([asset]);
        }
        if (onLinkAdded) {
            onLinkAdded(asset);
        }
    };

    return (
        <div className="space-y-3">
            <h4 className="text-sm font-bold text-text-heading flex items-center gap-2">
                <LinkIcon className="w-4 h-4 text-primary" /> {t('mediaBackoffice.toolbar.externalBtn')}
            </h4>
            <div className="flex flex-col sm:flex-row items-center gap-3">
                <input
                    type="url"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddLink();
                        }
                    }}
                    className="flex-1 w-full bg-surface-inset border border-border-subtle rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/40 focus:border-primary outline-none transition-all text-text-heading placeholder:text-text-caption"
                />
                <button
                    type="button"
                    onClick={handleAddLink}
                    disabled={!externalUrl.trim() || isLinking}
                    className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:pointer-events-none bg-surface-inset text-text-body hover:bg-state-active border border-border-subtle h-10 px-6 uppercase tracking-wider shrink-0"
                >
                    {isLinking ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : t('common.add', 'Add')}
                </button>
            </div>

            {error && (
                <div className="p-3 rounded-lg flex items-center gap-2 text-xs border bg-destructive/10 text-destructive border-destructive/20 font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
};
