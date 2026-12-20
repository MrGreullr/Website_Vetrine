import React from 'react';
import { useTranslation } from 'react-i18next';
import { BatchMediaUploadDropzone } from '@/components/Media/BatchMediaUploadDropzone';
import { AddExternalMediaLink } from '@/components/Media/AddExternalMediaLink';
import type { MediaAsset } from '@/types/media.types';

export interface MediaSelectUploadTabProps {
    moduleContext?: string;
    acceptedFileTypes?: string;
    onUploadComplete: (assets: MediaAsset[]) => void;
}

export const MediaSelectUploadTab: React.FC<MediaSelectUploadTabProps> = ({
    moduleContext,
    acceptedFileTypes,
    onUploadComplete
}) => {
    const { t } = useTranslation();

    return (
        <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-2xl mx-auto space-y-6 mt-2">
                <BatchMediaUploadDropzone
                    moduleContext={moduleContext}
                    acceptedFileTypes={acceptedFileTypes}
                    onUploadComplete={onUploadComplete}
                    maxConcurrent={3}
                />

                <div className="relative flex items-center justify-center">
                    <div className="border-t border-border-subtle w-full" />
                    <span className="bg-surface-sunken/20 px-3 text-[10px] uppercase font-bold text-text-caption absolute">
                        {t('common.or', 'OR')}
                    </span>
                </div>

                <AddExternalMediaLink
                    moduleContext={moduleContext}
                    onUploadComplete={onUploadComplete}
                />
            </div>
        </div>
    );
};
