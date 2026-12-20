import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, 
    Send, 
    Calendar, 
    ShieldCheck, 
    Loader2, 
    CheckCircle2, 
    Upload, 
    Trash2, 
    AlertCircle, 
    FileText, 
    Sparkles, 
    Building2,
    Clock
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';
import { trackMetaLead } from '@/lib/metaPixel';
import { SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import type { MediaAssetSummary } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { getLocalizedTypology } from '@/utils/enumLocalization';

interface VisitorSubmissionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    defaultBuilding?: string;
}

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const VisitorSubmissionDialog: React.FC<VisitorSubmissionDialogProps> = ({ 
    isOpen, 
    onClose, 
    defaultBuilding 
}) => {
    const { t } = useTranslation();
    const resolvedDefaultBuilding = defaultBuilding || t('submissions.flagshipItem', 'Flagship Catalog Item');
    const [submissionType, setSubmissionType] = useState<SubmissionType>(SubmissionType.PrivateTour);
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [typologyInterest, setTypologyInterest] = useState('F3');
    const [preferredDate, setPreferredDate] = useState('');
    const [preferredTimeSlot, setPreferredTimeSlot] = useState('09:00 - 11:00');
    const [message, setMessage] = useState('');
    
    // Media attachment state
    const [attachedFiles, setAttachedFiles] = useState<MediaAssetSummary[]>([]);
    const [isUploadingFile, setIsUploadingFile] = useState(false);
    
    // Ref to track uncommitted media IDs for server cleanup if canceled
    const uploadedFileIdsRef = useRef<string[]>([]);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const todayLocal = useMemo(() => {
        const now = new Date();
        return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
            .toISOString()
            .split('T')[0];
    }, []);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    // Clear uncommitted media state on dismissal
    const cleanupOrphanedFiles = () => {
        uploadedFileIdsRef.current = [];
    };

    if (!isOpen) return null;

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setError(null);
        setIsUploadingFile(true);

        try {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];

                if (!ALLOWED_MIME_TYPES.includes(file.type)) {
                    setError('Format non supporté. Veuillez sélectionner un fichier PDF, PNG, JPG ou WEBP.');
                    continue;
                }

                if (file.size > MAX_FILE_SIZE_BYTES) {
                    setError(`Le fichier ${file.name} dépasse la limite de 10 Mo.`);
                    continue;
                }

                const mediaSummary = await visitorSubmissionService.uploadMedia(file);
                setAttachedFiles(prev => [...prev, mediaSummary]);
                uploadedFileIdsRef.current.push(mediaSummary.id);
            }
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : t('dialogs.visitorModal.errorGeneral', 'Erreur lors du téléchargement du fichier.');
            setError(errMsg);
        } finally {
            setIsUploadingFile(false);
            e.target.value = '';
        }
    };

    const handleRemoveFile = (fileId: string) => {
        setAttachedFiles(prev => prev.filter(f => f.id !== fileId));
        uploadedFileIdsRef.current = uploadedFileIdsRef.current.filter(id => id !== fileId);
    };

    const handleDismiss = () => {
        cleanupOrphanedFiles();
        handleReset();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (submissionType === SubmissionType.PrivateTour && (!preferredDate || preferredDate.trim() === '')) {
            setError(t('dialogs.visitorModal.preferredDate', 'Veuillez sélectionner une date souhaitée pour planifier votre visite.'));
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            await visitorSubmissionService.create({
                fullName,
                phone,
                email: email || undefined,
                buildingName: resolvedDefaultBuilding,
                typologyInterest,
                type: submissionType,
                message: message || undefined,
                preferredDate: submissionType === SubmissionType.PrivateTour ? preferredDate : undefined,
                preferredTimeSlot: submissionType === SubmissionType.PrivateTour ? preferredTimeSlot : undefined,
                mediaAssetIds: submissionType !== SubmissionType.PrivateTour && attachedFiles.length > 0 ? attachedFiles.map(f => f.id) : undefined
            });

            uploadedFileIdsRef.current = [];
            setIsSuccess(true);
            trackMetaLead({ content_name: `Demande ${submissionType} - ${resolvedDefaultBuilding}` });
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : t('dialogs.visitorModal.errorGeneral', 'Une erreur est survenue lors de l\'envoi.');
            setError(errMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setIsSuccess(false);
        setFullName('');
        setPhone('');
        setEmail('');
        setMessage('');
        setPreferredDate('');
        setPreferredTimeSlot('09:00 - 11:00');
        setTypologyInterest('F3');
        setAttachedFiles([]);
        setError(null);
        onClose();
    };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 text-foreground font-sans">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity" 
                onClick={handleDismiss} 
            />
            
            {/* Modal Card */}
            <div className="relative w-full max-w-2xl bg-card text-foreground border border-border-subtle shadow-2xl rounded-2xl md:rounded-3xl overflow-hidden animate-fade-in z-10 max-h-[92vh] flex flex-col">
                
                {/* Luxury Emerald Banner Header */}
                <div className="bg-[#0F2822] text-[#faf5e6] px-6 py-5 sm:px-8 sm:py-6 border-b border-secondary/20 relative shrink-0">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-2xl pointer-events-none" />
                    
                    <button 
                        onClick={handleDismiss}
                        className="absolute top-4 sm:top-6 right-4 sm:right-6 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-all"
                        aria-label={t('dialogs.close', 'Fermer')}
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-[11px] font-bold uppercase tracking-wider mb-2">
                        <Sparkles className="w-3 h-3" />
                        {t('dialogs.visitorModal.badge', 'Service Commercial Privé')}
                    </div>

                    <h2 className="font-heading font-bold text-xl sm:text-2xl text-white tracking-tight flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-secondary shrink-0" />
                        {resolvedDefaultBuilding}
                    </h2>
                    <p className="text-white/70 text-xs sm:text-sm mt-1 max-w-lg">
                        {submissionType === SubmissionType.PrivateTour
                            ? t('dialogs.visitorModal.tourSubtitle', 'Planifiez un rendez-vous privé et découvrez nos offres en compagnie de nos conseillers.')
                            : t('dialogs.visitorModal.inquirySubtitle', 'Posez vos questions sur nos offres, les modalités et les spécifications détaillées.')}
                    </p>
                </div>

                {/* Modal Body */}
                <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
                    {isSuccess ? (
                        <div className="text-center py-10 space-y-4 animate-fade-in">
                            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
                                <CheckCircle2 className="w-8 h-8" />
                            </div>
                            <h3 className="font-heading font-bold text-2xl text-text-heading">
                                {t('dialogs.visitorModal.successTitle', 'Votre Demande a été Enregistrée')}
                            </h3>
                            <p className="text-sm text-text-caption max-w-md mx-auto leading-relaxed">
                                {submissionType === SubmissionType.PrivateTour
                                    ? t('dialogs.visitorModal.successTourDesc', 'Our team will contact you shortly to confirm your scheduled appointment.')
                                    : t('dialogs.visitorModal.successInquiryDesc', 'Notre équipe commerciale étudiera vos critères et vous répondra dans les plus brefs délais.')}
                            </p>
                            <button 
                                onClick={handleReset} 
                                className="mt-4 px-6 py-2.5 bg-secondary text-secondary-foreground text-xs font-bold uppercase tracking-wider rounded-xl hover:brightness-110 shadow-glow transition-all"
                            >
                                {t('dialogs.appModal.closeWindow', 'Fermer cette fenêtre')}
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Segmented Type Switcher */}
                            <div className="grid grid-cols-2 gap-2 p-1.5 bg-surface-floating border border-border-subtle rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setSubmissionType(SubmissionType.PrivateTour)}
                                    className={`py-2.5 px-3 text-xs font-bold tracking-wider uppercase rounded-lg transition-all flex items-center justify-center gap-2 ${
                                        submissionType === SubmissionType.PrivateTour 
                                            ? 'bg-secondary text-secondary-foreground shadow-sm' 
                                            : 'text-text-caption hover:text-text-heading'
                                    }`}
                                >
                                    <Calendar className="w-4 h-4" /> 
                                    <span>{t('dialogs.visitorModal.privateTourTab', 'Visite Privée')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSubmissionType(SubmissionType.GeneralInquiry)}
                                    className={`py-2.5 px-3 text-xs font-bold tracking-wider uppercase rounded-lg transition-all flex items-center justify-center gap-2 ${
                                        submissionType === SubmissionType.GeneralInquiry 
                                            ? 'bg-secondary text-secondary-foreground shadow-sm' 
                                            : 'text-text-caption hover:text-text-heading'
                                    }`}
                                >
                                    <Send className="w-4 h-4" /> 
                                    <span>{t('dialogs.visitorModal.generalInquiryTab', 'Renseignements')}</span>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-5">
                                {error && (
                                    <div className="p-3.5 bg-destructive/10 text-destructive text-xs rounded-xl border border-destructive/20 flex items-center gap-2 animate-fade-in">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>{error}</span>
                                    </div>
                                )}

                                {/* Identity Fields */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                            {t('dialogs.visitorModal.fullName', 'Nom Complet')} <span className="text-destructive">*</span>
                                        </label>
                                        <input 
                                            type="text" 
                                            required 
                                            value={fullName} 
                                            onChange={e => setFullName(e.target.value)} 
                                            placeholder={t('dialogs.visitorModal.fullNamePlaceholder', 'Ex: Mohamed Benali')} 
                                            className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                            {t('dialogs.visitorModal.phone', 'Numéro de Téléphone')} <span className="text-destructive">*</span>
                                        </label>
                                        <input 
                                            type="tel" 
                                            required 
                                            value={phone} 
                                            onChange={e => setPhone(e.target.value)} 
                                            placeholder={t('dialogs.visitorModal.phonePlaceholder', 'Ex: 0550 00 00 00')} 
                                            className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors" 
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                            {t('dialogs.visitorModal.email', 'Email (Optionnel)')}
                                        </label>
                                        <input 
                                            type="email" 
                                            value={email} 
                                            onChange={e => setEmail(e.target.value)} 
                                            placeholder={t('dialogs.visitorModal.emailPlaceholder', 'nom@exemple.com')} 
                                            className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                            {t('dialogs.visitorModal.typology', 'Typologie Souhaitée')}
                                        </label>
                                        <select
                                            value={typologyInterest}
                                            onChange={e => setTypologyInterest(e.target.value)}
                                            className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors"
                                        >
                                            <option value="F2">{getLocalizedTypology('F2', t)}</option>
                                            <option value="F3">{getLocalizedTypology('F3', t)}</option>
                                            <option value="F4">{getLocalizedTypology('F4', t)}</option>
                                            <option value="Duplex">{getLocalizedTypology('Duplex', t)}</option>
                                            <option value="Attique">{getLocalizedTypology('Attique', t)}</option>
                                            <option value="Commercial">{getLocalizedTypology('Commercial', t)}</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Appointment Scheduler Card */}
                                {submissionType === SubmissionType.PrivateTour && (
                                    <div className="p-4 rounded-xl bg-secondary/5 border border-secondary/20 space-y-3">
                                        <div className="flex items-center gap-2 text-xs font-bold text-secondary uppercase tracking-wider">
                                            <Clock className="w-4 h-4" />
                                            {t('dialogs.visitorModal.timeSlot', 'Créneau de Rendez-vous Souhaité')}
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[11px] font-semibold text-text-caption mb-1 block">
                                                    {t('dialogs.visitorModal.preferredDate', 'Date souhaitée')} *
                                                </label>
                                                <input 
                                                    type="date" 
                                                    required 
                                                    min={todayLocal} 
                                                    value={preferredDate} 
                                                    onChange={e => setPreferredDate(e.target.value)} 
                                                    className="w-full bg-background border border-border-subtle focus:border-secondary px-3.5 py-2 text-sm rounded-lg outline-none" 
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-semibold text-text-caption mb-1 block">
                                                    {t('dialogs.visitorModal.timeSlot', 'Plage horaire')}
                                                </label>
                                                <select 
                                                    value={preferredTimeSlot} 
                                                    onChange={e => setPreferredTimeSlot(e.target.value)} 
                                                    className="w-full bg-background border border-border-subtle focus:border-secondary px-3.5 py-2 text-sm rounded-lg outline-none"
                                                >
                                                    <option>09:00 - 11:00</option>
                                                    <option>11:00 - 13:00</option>
                                                    <option>14:00 - 16:00</option>
                                                    <option>16:00 - 18:00</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                        {t('dialogs.visitorModal.message', 'Message ou Spécifications')}
                                    </label>
                                    <textarea 
                                        rows={3} 
                                        value={message} 
                                        onChange={e => setMessage(e.target.value)} 
                                        placeholder={t('dialogs.visitorModal.messagePlaceholder', 'Précisez votre demande, étage souhaité ou toute question sur les plans...')} 
                                        className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none resize-none transition-colors" 
                                    />
                                </div>

                                {/* Luxury File Upload Dropzone (Information / General Inquiry only) */}
                                {submissionType !== SubmissionType.PrivateTour && (
                                <div>
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                        {t('dialogs.visitorModal.uploadDocuments', 'Pièces Jointes & Documents (Plans, justificatifs, CV)')}
                                    </label>
                                    <div className="border-2 border-dashed border-border-subtle rounded-xl p-4 text-center hover:border-secondary/50 transition-colors bg-surface-floating/30">
                                        <input
                                            type="file"
                                            id="visitor-dialog-file-upload"
                                            multiple
                                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                                            onChange={handleFileUpload}
                                            disabled={isUploadingFile}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="visitor-dialog-file-upload"
                                            className="cursor-pointer flex flex-col items-center justify-center gap-1.5"
                                        >
                                            <Upload className="w-5 h-5 text-secondary" />
                                            <span className="text-xs font-bold text-text-heading">
                                                {isUploadingFile 
                                                    ? t('dialogs.appModal.uploading', 'Téléchargement en cours...') 
                                                    : t('dialogs.appModal.uploadButton', 'Cliquez pour sélectionner un document ou déposez-le ici')}
                                            </span>
                                            <span className="text-[11px] text-text-caption">
                                                {t('submissions.fileLimitHint', 'PDF, JPG, PNG, WEBP — Max 10 MB')}
                                            </span>
                                        </label>
                                    </div>

                                    {/* Uploaded Files Chips */}
                                    {attachedFiles.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            {attachedFiles.map(file => (
                                                <div 
                                                    key={file.id} 
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-floating border border-border-subtle text-xs"
                                                >
                                                    <FileText className="w-3.5 h-3.5 text-secondary shrink-0" />
                                                    <span className="font-medium text-text-heading max-w-[160px] truncate">
                                                        {file.fileName}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveFile(file.id)}
                                                        className="text-text-caption hover:text-destructive transition-colors ml-1"
                                                        title={t('common.delete', 'Delete')}
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                )}

                                {/* Submit CTA */}
                                <button 
                                    type="submit" 
                                    disabled={isSubmitting || isUploadingFile} 
                                    className="w-full bg-secondary hover:brightness-110 disabled:opacity-50 text-secondary-foreground font-bold text-xs uppercase tracking-widest py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-glow"
                                >
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                    <span>
                                        {isSubmitting 
                                            ? t('dialogs.visitorModal.submitting', 'Traitement en cours...') 
                                            : submissionType === SubmissionType.PrivateTour 
                                                ? t('dialogs.visitorModal.submitTour', 'Confirmer le Rendez-vous') 
                                                : t('dialogs.visitorModal.submitInquiry', 'Envoyer la Demande')}
                                    </span>
                                </button>
                                
                                <div className="flex items-center justify-center gap-1.5 text-[11px] text-text-caption">
                                    <ShieldCheck className="w-3.5 h-3.5 text-secondary" /> {t('submissions.gdprStrictNotice', 'Data protected and processed with strict confidentiality.')}
                                </div>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};