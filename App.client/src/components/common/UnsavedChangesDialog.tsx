import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UnsavedChangesDialogProps {
    isOpen: boolean;
    onCancel: () => void;
    onConfirm: () => void;
    title?: string;
    description?: string;
}

export const UnsavedChangesDialog: React.FC<UnsavedChangesDialogProps> = ({
    isOpen,
    onCancel,
    onConfirm,
    title,
    description
}) => {
    const { t } = useTranslation();
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="unsaved-changes-title"
        >
            <div className="bg-surface-floating rounded-2xl border border-destructive/30 max-w-md w-full p-6 shadow-2xl space-y-5 animate-modal-in">
                <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-destructive/15 text-destructive shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 id="unsaved-changes-title" className="text-base font-heading font-bold text-text-heading">
                            {title || t('unsavedChanges.title')}
                        </h3>
                    </div>
                </div>

                <p className="text-xs text-text-body leading-relaxed">
                    {description || t('unsavedChanges.description')}
                </p>

                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        className="text-xs font-semibold cursor-pointer"
                    >
                        {t('unsavedChanges.stayBtn')}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={onConfirm}
                        className="text-xs font-bold cursor-pointer"
                    >
                        {t('unsavedChanges.leaveBtn')}
                    </Button>
                </div>
            </div>
        </div>
    );
};
