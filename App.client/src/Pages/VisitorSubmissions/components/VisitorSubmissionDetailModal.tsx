import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { 
    X, User, Phone, Mail, Calendar, Clock, 
    MessageSquare, MapPin, Home, Tag, Paperclip, 
    CheckCircle, Download, Loader2, Eye
} from 'lucide-react';
import type { VisitorSubmission } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { SubmissionStatus, SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';
import { getLocalizedSubmissionStatus, getLocalizedTypology } from '@/utils/enumLocalization';
import { getAllowedStatuses, formatLocalDate } from './submissionUtils';
import { SubmissionMediaLightbox } from './SubmissionMediaLightbox';

interface VisitorSubmissionDetailModalProps {
    submission: VisitorSubmission | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdateStatus: (id: string, status: SubmissionStatus) => void;
}

export const VisitorSubmissionDetailModal: React.FC<VisitorSubmissionDetailModalProps> = ({
    submission,
    isOpen,
    onClose,
    onUpdateStatus
}) => {
    const { t } = useTranslation();
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [previewAsset, setPreviewAsset] = useState<{ id: string; fileName: string } | null>(null);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isOpen]);

    if (!isOpen || !submission) return null;

    const isPrivateTour = submission.type === SubmissionType.PrivateTour;
    const allowedStatuses = getAllowedStatuses(submission.status);
    const canMarkCompleted = allowedStatuses.includes(SubmissionStatus.Completed) && submission.status !== SubmissionStatus.Completed;

    const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newStatus = Number(e.target.value) as SubmissionStatus;
        if (allowedStatuses.includes(newStatus)) {
            onUpdateStatus(submission.id, newStatus);
        }
    };

    const handleDownloadMedia = async (mediaId: string, fileName: string) => {
        try {
            setDownloadingId(mediaId);
            const { data, contentType } = await visitorSubmissionService.downloadMedia(mediaId);

            const blob = new Blob([data], { type: contentType });
            const downloadUrl = window.URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            
            setTimeout(() => {
                link.remove();
                window.URL.revokeObjectURL(downloadUrl);
            }, 1000);
        } catch (error) {
            console.error('Failed to download media attachment:', error);
        } finally {
            setDownloadingId(null);
        }
    };

    const modalContent = (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-fade-in">
            <div 
                className="relative w-full max-w-3xl max-h-[90vh] bg-surface-raised rounded-2xl shadow-2xl border border-border-subtle overflow-hidden flex flex-col animate-modal-in"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-border-subtle bg-surface-sunken">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-[#e0ddd5] text-primary border border-primary/20">
                                {isPrivateTour ? t('dialogs.submissionDetail.privateTour', 'Visite Privée') : t('dialogs.submissionDetail.directMessage', 'Message Direct')}
                            </span>
                            {!submission.isRead && (
                                <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-secondary/10 text-secondary border border-secondary/20">
                                    {t('dialogs.submissionDetail.newBadge', 'Nouveau')}
                                </span>
                            )}
                        </div>
                        <h2 className="text-xl font-heading font-bold text-text-heading">
                            {t('dialogs.submissionDetail.title', 'Détails de la demande')}
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-9 w-9 flex items-center justify-center rounded-xl bg-surface-inset border border-border-subtle text-text-caption hover:bg-state-hover hover:text-text-heading transition-all"
                        aria-label={t('dialogs.submissionDetail.close', 'Fermer')}
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto flex-1 p-6 custom-scrollbar bg-surface space-y-6">
                    {/* Contact Info Card */}
                    <div className="p-5 rounded-xl border border-border-subtle bg-surface-inset shadow-sm space-y-4">
                        <h3 className="text-xs font-bold text-text-heading uppercase tracking-[0.15em] flex items-center gap-2 mb-4">
                            <User className="w-4 h-4 text-primary" /> {t('dialogs.submissionDetail.clientInfo', 'Informations Client')}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.fullName', 'Nom Complet')}</span>
                                <span className="text-sm font-bold text-text-heading">{submission.fullName}</span>
                            </div>
                            <div>
                                <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.phone', 'Téléphone')}</span>
                                <a href={`tel:${submission.phone}`} className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5" /> {submission.phone}
                                </a>
                            </div>
                            {submission.email && (
                                <div className="sm:col-span-2">
                                    <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.email', 'Email')}</span>
                                    <a href={`mailto:${submission.email}`} className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5" /> {submission.email}
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Project/Tour Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 rounded-xl border border-border-subtle bg-surface-inset shadow-sm">
                            <h3 className="text-xs font-bold text-text-heading uppercase tracking-[0.15em] flex items-center gap-2 mb-4">
                                <Home className="w-4 h-4 text-primary" /> {t('dialogs.submissionDetail.projectInterest', 'Intérêt Projet')}
                            </h3>
                            <div className="space-y-3">
                                <div>
                                    <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.residence', 'Résidence')}</span>
                                    <span className="text-sm font-medium text-text-body flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5" /> {submission.buildingName || t('dialogs.submissionDetail.notSpecified', 'Non spécifié')}
                                    </span>
                                </div>
                                <div>
                                    <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.typology', 'Typologie')}</span>
                                    <span className="text-sm font-medium text-text-body flex items-center gap-1.5">
                                        <Tag className="w-3.5 h-3.5" /> {submission.typologyInterest ? getLocalizedTypology(submission.typologyInterest, t) : t('dialogs.submissionDetail.notSpecified', 'Non spécifié')}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {isPrivateTour && (
                            <div className="p-5 rounded-xl border border-border-subtle bg-surface-inset shadow-sm">
                                <h3 className="text-xs font-bold text-text-heading uppercase tracking-[0.15em] flex items-center gap-2 mb-4">
                                    <Calendar className="w-4 h-4 text-primary" /> {t('dialogs.submissionDetail.appointmentDetails', 'Détails Rendez-vous')}
                                </h3>
                                <div className="space-y-3">
                                    <div>
                                        <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.preferredDate', 'Date Souhaitée')}</span>
                                        <span className="text-sm font-medium text-text-body flex items-center gap-1.5">
                                            <Calendar className="w-3.5 h-3.5" /> 
                                            {formatLocalDate(submission.preferredDate, t('dialogs.submissionDetail.notSpecified', 'Non spécifié'))}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="block text-[10px] uppercase text-text-caption font-bold tracking-wider mb-1">{t('dialogs.submissionDetail.preferredTimeSlot', 'Créneau Horaire')}</span>
                                        <span className="text-sm font-medium text-text-body flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5" /> {submission.preferredTimeSlot || t('dialogs.submissionDetail.notSpecified', 'Non spécifié')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Message Body */}
                    {submission.message && (
                        <div className="p-5 rounded-xl border border-border-subtle bg-surface-inset shadow-sm">
                            <h3 className="text-xs font-bold text-text-heading uppercase tracking-[0.15em] flex items-center gap-2 mb-3">
                                <MessageSquare className="w-4 h-4 text-primary" /> {t('dialogs.submissionDetail.message', 'Message')}
                            </h3>
                            <p className="text-sm text-text-body whitespace-pre-wrap leading-relaxed">
                                {submission.message}
                            </p>
                        </div>
                    )}

                    {/* Media Attachments */}
                    {submission.mediaAssets && submission.mediaAssets.length > 0 && (
                        <div className="p-5 rounded-xl border border-border-subtle bg-surface-inset shadow-sm">
                            <h3 className="text-xs font-bold text-text-heading uppercase tracking-[0.15em] flex items-center gap-2 mb-3">
                                <Paperclip className="w-4 h-4 text-primary" /> {t('dialogs.submissionDetail.attachments', 'Pièces Jointes')} ({submission.mediaAssets.length})
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {submission.mediaAssets.map((media) => {
                                    const isDownloading = downloadingId === media.id;
                                    const fileName = media.fileName || t('dialogs.submissionDetail.document', 'Document');

                                    return (
                                        <div 
                                            key={media.id} 
                                            className="px-3 py-2 text-xs font-medium bg-surface-raised border border-border-subtle rounded-lg flex items-center gap-2 hover:border-primary transition-colors"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setPreviewAsset({ id: media.id, fileName })}
                                                className="flex items-center gap-2 text-text-heading hover:text-primary transition-colors text-left font-medium cursor-pointer"
                                                title={t('dialogs.submissionDetail.clickToPreview', 'Cliquer pour afficher et zoomer')}
                                            >
                                                <Eye className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                                <span className="truncate max-w-[180px]" title={fileName}>
                                                    {fileName}
                                                </span>
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isDownloading}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDownloadMedia(media.id, fileName);
                                                }}
                                                className="p-1 text-text-caption hover:text-primary transition-colors border-l border-border-subtle ml-1 disabled:opacity-50 cursor-pointer"
                                                title={t('dialogs.submissionDetail.downloadFile', 'Télécharger le fichier')}
                                            >
                                                {isDownloading ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                                ) : (
                                                    <Download className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-5 border-t border-border-subtle bg-surface-sunken flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <label className="text-xs font-bold text-text-heading uppercase tracking-wider">{t('dialogs.submissionDetail.statusLabel', 'Statut :')}</label>
                        <select
                            value={submission.status}
                            onChange={handleStatusChange}
                            className="bg-surface border border-border-subtle text-text-body text-sm px-4 py-2 rounded-lg focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all flex-1 sm:flex-none"
                        >
                            <option value={SubmissionStatus.Pending} disabled={!allowedStatuses.includes(SubmissionStatus.Pending)}>
                                {getLocalizedSubmissionStatus(SubmissionStatus.Pending, t)}
                            </option>
                            <option value={SubmissionStatus.Contacted} disabled={!allowedStatuses.includes(SubmissionStatus.Contacted)}>
                                {getLocalizedSubmissionStatus(SubmissionStatus.Contacted, t)}
                            </option>
                            <option value={SubmissionStatus.Scheduled} disabled={!allowedStatuses.includes(SubmissionStatus.Scheduled)}>
                                {getLocalizedSubmissionStatus(SubmissionStatus.Scheduled, t)}
                            </option>
                            <option value={SubmissionStatus.Completed} disabled={!allowedStatuses.includes(SubmissionStatus.Completed)}>
                                {getLocalizedSubmissionStatus(SubmissionStatus.Completed, t)}
                            </option>
                            <option value={SubmissionStatus.Archived} disabled={!allowedStatuses.includes(SubmissionStatus.Archived)}>
                                {getLocalizedSubmissionStatus(SubmissionStatus.Archived, t)}
                            </option>
                        </select>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto">
                        {canMarkCompleted && (
                            <button
                                type="button"
                                onClick={() => onUpdateStatus(submission.id, SubmissionStatus.Completed)}
                                className="flex-1 sm:flex-none px-4 py-2 text-sm font-bold rounded-lg border border-border-subtle bg-surface hover:bg-state-hover text-text-heading transition-colors flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <CheckCircle className="w-4 h-4 text-green-500" /> {t('dialogs.submissionDetail.markCompleted', 'Marquer Traité')}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 sm:flex-none px-6 py-2 bg-primary text-primary-foreground font-bold text-sm rounded-lg hover:bg-primary/90 transition-transform active:scale-95 cursor-pointer"
                        >
                            {t('dialogs.submissionDetail.close', 'Fermer')}
                        </button>
                    </div>
                </div>

                {/* Lightbox Overlay */}
                <SubmissionMediaLightbox
                    asset={previewAsset}
                    onClose={() => setPreviewAsset(null)}
                    onDownload={handleDownloadMedia}
                />
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};
