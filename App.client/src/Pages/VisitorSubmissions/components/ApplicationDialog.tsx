import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, 
    Send, 
    Briefcase, 
    Handshake, 
    CheckCircle2, 
    ShieldCheck, 
    FileText, 
    Loader2, 
    Upload, 
    Trash2, 
    Sparkles, 
    AlertCircle 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';
import { SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { OuedknissIcon, TikTokIcon, LinkedInIcon } from '@/components/icons';

interface ApplicationDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

type RequestType = 'Candidature' | 'Partenariat';

export const ApplicationDialog: React.FC<ApplicationDialogProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const { companyInfo } = useSiteSettings();
    const [requestType, setRequestType] = useState<RequestType>('Candidature');
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [consentGiven, setConsentGiven] = useState(false);
    
    // File upload state
    const [attachedFiles, setAttachedFiles] = useState<{ id: string; name: string }[]>([]);
    const [isUploadingFile, setIsUploadingFile] = useState(false);
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setError(null);
        setIsUploadingFile(true);

        try {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (file.size > 10 * 1024 * 1024) {
                    setError(`Le fichier ${file.name} dépasse la limite de 10 Mo.`);
                    continue;
                }
                const mediaSummary = await visitorSubmissionService.uploadMedia(file);
                setAttachedFiles(prev => [...prev, { id: mediaSummary.id, name: mediaSummary.fileName }]);
            }
        } catch {
            setError(t('dialogs.appModal.errorDefault', 'Erreur lors du téléchargement du fichier. Formats acceptés : PDF, DOCX, JPG, PNG.'));
        } finally {
            setIsUploadingFile(false);
            e.target.value = '';
        }
    };

    const removeAttachedFile = (idToRemove: string) => {
        setAttachedFiles(prev => prev.filter(f => f.id !== idToRemove));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!consentGiven) {
            setError(t('dialogs.appModal.errorRequiredConsent', 'Veuillez accepter le traitement confidentiel de vos données pour poursuivre.'));
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            const mediaAssetIds = attachedFiles.map(f => f.id);

            const submissionType = requestType === 'Candidature' 
                ? SubmissionType.JobApplication 
                : SubmissionType.Partnership;

            await visitorSubmissionService.create({
                fullName,
                phone,
                email: email || undefined,
                buildingName: 'Siège / Corporate',
                typologyInterest: requestType === 'Candidature' ? 'Recrutement' : 'Partenariat',
                type: submissionType,
                message: message,
                mediaAssetIds: mediaAssetIds.length > 0 ? mediaAssetIds : undefined
            });
            
            setIsSuccess(true);
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : t('dialogs.appModal.errorDefault', 'Une erreur est survenue lors de l\'envoi de votre dossier.');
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
        setConsentGiven(false);
        setAttachedFiles([]);
        setError(null);
        onClose();
    };

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 text-foreground font-sans">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity" 
                onClick={handleReset} 
            />
            
            {/* Modal Card */}
            <div className="relative w-full max-w-2xl bg-card text-foreground border border-border-subtle shadow-2xl rounded-2xl md:rounded-3xl overflow-hidden animate-fade-in z-10 max-h-[92vh] flex flex-col">
                
                {/* Luxury Emerald Banner Header */}
                <div className="bg-[#0F2822] text-[#faf5e6] px-6 py-5 sm:px-8 sm:py-6 border-b border-secondary/20 relative shrink-0">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-2xl pointer-events-none" />
                    
                    <button 
                        onClick={handleReset}
                        className="absolute top-4 sm:top-6 right-4 sm:right-6 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-all"
                        aria-label={t('dialogs.close', 'Fermer')}
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-[11px] font-bold uppercase tracking-wider mb-2">
                        <Sparkles className="w-3 h-3" />
                        {t('dialogs.appModal.badge', 'Carrières & Partenariats')}
                    </div>

                    <h2 className="font-heading font-bold text-xl sm:text-2xl text-white tracking-tight">
                        {t('dialogs.appModal.title', 'Join Our Platform Team')}
                    </h2>
                    <p className="text-white/70 text-xs sm:text-sm mt-1 max-w-lg">
                        {t('dialogs.appModal.subtitle', 'Déposez votre candidature spontanée ou présentez vos propositions foncières et opportunités de partenariat.')}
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
                                {t('dialogs.appModal.successTitle', 'Dossier Transmis avec Succès')}
                            </h3>
                            <p className="text-sm text-text-caption max-w-md mx-auto leading-relaxed">
                                {t('dialogs.appModal.successDesc', 'Thank you for your application. Our team will review your submission and get back to you.')}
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
                                    onClick={() => setRequestType('Candidature')}
                                    className={`py-2.5 px-3 text-xs font-bold tracking-wider uppercase rounded-lg transition-all flex items-center justify-center gap-2 ${
                                        requestType === 'Candidature' 
                                            ? 'bg-secondary text-secondary-foreground shadow-sm' 
                                            : 'text-text-caption hover:text-text-heading'
                                    }`}
                                >
                                    <Briefcase className="w-4 h-4" /> 
                                    <span>{t('dialogs.appModal.candidateTab', 'Candidature & CV')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRequestType('Partenariat')}
                                    className={`py-2.5 px-3 text-xs font-bold tracking-wider uppercase rounded-lg transition-all flex items-center justify-center gap-2 ${
                                        requestType === 'Partenariat' 
                                            ? 'bg-secondary text-secondary-foreground shadow-sm' 
                                            : 'text-text-caption hover:text-text-heading'
                                    }`}
                                >
                                    <Handshake className="w-4 h-4" /> 
                                    <span>{t('dialogs.appModal.partnershipTab', 'Partenariat & Foncier')}</span>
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
                                            {requestType === 'Candidature' 
                                                ? t('dialogs.appModal.candidateName', 'Nom et Prénom') 
                                                : t('dialogs.appModal.partnerName', 'Nom de l\'Entreprise / Contact')} <span className="text-destructive">*</span>
                                        </label>
                                        <input 
                                            type="text" 
                                            required 
                                            value={fullName} 
                                            onChange={e => setFullName(e.target.value)} 
                                            placeholder={requestType === 'Candidature' 
                                                ? t('dialogs.appModal.candidateNamePlaceholder', 'Ex: Amine Saidi') 
                                                : t('dialogs.appModal.partnerNamePlaceholder', 'Ex: Société d\'Engineering')} 
                                            className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                            {t('dialogs.appModal.phone', 'Téléphone')} <span className="text-destructive">*</span>
                                        </label>
                                        <input 
                                            type="tel" 
                                            required 
                                            value={phone} 
                                            onChange={e => setPhone(e.target.value)} 
                                            placeholder="Ex: 0550 00 00 00" 
                                            className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors" 
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                        {t('dialogs.appModal.email', 'Adresse Email')} <span className="text-destructive">*</span>
                                    </label>
                                    <input 
                                        type="email" 
                                        required 
                                        value={email} 
                                        onChange={e => setEmail(e.target.value)} 
                                        placeholder={t('dialogs.appModal.emailPlaceholder', 'nom@exemple.com')} 
                                        className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none transition-colors" 
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                        {t('dialogs.appModal.message', 'Message ou présentation')} <span className="text-destructive">*</span>
                                    </label>
                                    <textarea 
                                        rows={4} 
                                        required
                                        value={message} 
                                        onChange={e => setMessage(e.target.value)} 
                                        placeholder={t('dialogs.appModal.messagePlaceholder', 'Présentez brièvement vos compétences, votre projet ou votre offre...')} 
                                        className="w-full bg-background border border-border-subtle focus:border-secondary focus:ring-1 focus:ring-secondary/50 px-3.5 py-2.5 text-sm rounded-xl outline-none resize-none transition-colors" 
                                    />
                                </div>

                                {/* Luxury File Upload Dropzone */}
                                <div>
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wider mb-1.5">
                                        {t('dialogs.appModal.uploadTitle', 'Pièces Jointes & Documents')}
                                    </label>
                                    <div className="border-2 border-dashed border-border-subtle rounded-xl p-4 text-center hover:border-secondary/50 transition-colors bg-surface-floating/30">
                                        <input
                                            type="file"
                                            id="app-dialog-file-upload"
                                            multiple
                                            accept=".pdf,.doc,.docx,.jpg,.png,.webp"
                                            onChange={handleFileUpload}
                                            disabled={isUploadingFile}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="app-dialog-file-upload"
                                            className="cursor-pointer flex flex-col items-center justify-center gap-1.5"
                                        >
                                            <Upload className="w-5 h-5 text-secondary" />
                                            <span className="text-xs font-bold text-text-heading">
                                                {isUploadingFile 
                                                    ? t('dialogs.appModal.uploading', 'Téléchargement en cours...') 
                                                    : t('dialogs.appModal.uploadButton', 'Cliquez pour sélectionner un fichier ou déposez-le ici')}
                                            </span>
                                            <span className="text-[11px] text-text-caption">
                                                {t('dialogs.appModal.uploadHint', 'PDF, DOCX, JPG, PNG — Jusqu\'à 10 Mo par document')}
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
                                                        {file.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeAttachedFile(file.id)}
                                                        className="text-text-caption hover:text-destructive transition-colors ml-1"
                                                        title="Supprimer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Consent Checkbox */}
                                <label className="flex items-start gap-3 p-3 rounded-xl bg-surface-floating/50 border border-border-subtle cursor-pointer group">
                                    <div className="relative flex items-center justify-center mt-0.5 shrink-0">
                                        <input 
                                            type="checkbox" 
                                            required
                                            checked={consentGiven}
                                            onChange={(e) => setConsentGiven(e.target.checked)}
                                            className="peer sr-only" 
                                        />
                                        <div className="w-4 h-4 border-2 border-border-subtle rounded-md peer-checked:bg-secondary peer-checked:border-secondary transition-colors" />
                                        <CheckCircle2 className="absolute w-3.5 h-3.5 text-secondary-foreground opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={3} />
                                    </div>
                                    <span className="text-xs text-text-caption leading-relaxed group-hover:text-text-body transition-colors">
                                        {t('dialogs.appModal.consentText', 'I accept that my personal information and attachments will be processed in accordance with the privacy policy. *')}
                                    </span>
                                </label>

                                {/* Submit CTA */}
                                <button 
                                    type="submit" 
                                    disabled={isSubmitting || !consentGiven || isUploadingFile} 
                                    className="w-full bg-secondary hover:brightness-110 disabled:opacity-50 text-secondary-foreground font-bold text-xs uppercase tracking-widest py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-glow"
                                >
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                    <span>
                                        {isSubmitting 
                                            ? t('dialogs.appModal.submitting', 'Envoi en cours...') 
                                            : t('dialogs.appModal.submit', 'Transmettre le dossier')}
                                    </span>
                                </button>
                                
                                <div className="pt-2 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-caption">
                                    <div className="flex items-center gap-1.5 text-[11px]">
                                        <ShieldCheck className="w-3.5 h-3.5 text-secondary shrink-0" />
                                        <span>{t('submissions.privacyHeader', 'Privacy & Data Protection')}</span>
                                    </div>

                                    {/* Direct Social Channels */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] uppercase tracking-wider text-text-caption font-semibold">
                                            {t('submissions.directContactLabel', 'Direct contact:')}
                                        </span>
                                        <a
                                            href={companyInfo.whatsAppHref}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="WhatsApp"
                                            className="w-7 h-7 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 flex items-center justify-center transition-all hover:scale-105 shadow-sm"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                                                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                                            </svg>
                                        </a>
                                        <a
                                            href={companyInfo.facebook}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Facebook"
                                            className="w-7 h-7 rounded-full bg-sky-500/10 hover:bg-sky-500/20 text-sky-500 border border-sky-500/30 flex items-center justify-center transition-all hover:scale-105 shadow-sm"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                                                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                                            </svg>
                                        </a>
                                        <a
                                            href={companyInfo.instagram}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Instagram"
                                            className="w-7 h-7 rounded-full bg-pink-500/10 hover:bg-pink-500/20 text-pink-500 border border-pink-500/30 flex items-center justify-center transition-all hover:scale-105 shadow-sm"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                                                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                                                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                                            </svg>
                                        </a>
                                        {companyInfo.linkedin && (
                                            <a
                                                href={companyInfo.linkedin}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="LinkedIn"
                                                className="w-7 h-7 rounded-full bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] border border-[#0A66C2]/30 flex items-center justify-center transition-all hover:scale-105 shadow-sm"
                                            >
                                                <LinkedInIcon className="w-3.5 h-3.5" />
                                            </a>
                                        )}
                                        {companyInfo.tiktok && (
                                            <a
                                                href={companyInfo.tiktok}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="TikTok"
                                                className="w-7 h-7 rounded-full bg-neutral-500/10 hover:bg-neutral-500/20 text-neutral-200 border border-neutral-500/30 flex items-center justify-center transition-all hover:scale-105 shadow-sm"
                                            >
                                                <TikTokIcon className="w-3.5 h-3.5" />
                                            </a>
                                        )}
                                        {companyInfo.ouedkniss && (
                                            <a
                                                href={companyInfo.ouedkniss}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Store Ouedkniss"
                                                className="w-7 h-7 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center transition-all hover:scale-105 shadow-sm p-1"
                                            >
                                                <OuedknissIcon className="w-4 h-4 object-contain" />
                                            </a>
                                        )}
                                    </div>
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