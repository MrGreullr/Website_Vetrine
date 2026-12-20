import React, { useState, useEffect } from 'react';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import type { CatalogItemSummaryDto } from '@/features/catalog/types/catalog.type';
import { 
    Send, 
    Upload, 
    CheckCircle2, 
    AlertCircle, 
    FileText, 
    X
} from 'lucide-react';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { visitorSubmissionService } from '@/features/VisitorSubmissions/services/visitorSubmissionService';
import { trackMetaLead } from '@/lib/metaPixel';
import { SubmissionType } from '@/features/VisitorSubmissions/types/visitorSubmission';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { ContactShowroomCard } from './Components/ContactShowroomCard';
import { ContactHero } from './Components/ContactHero';
import { useTranslation } from 'react-i18next';
import { useLanguageStore } from '@/stores/language.store';

interface UploadedFileState {
    id: string;
    name: string;
    size?: number;
}

export default function ContactPage() {
    const { t } = useTranslation();
    const { companyInfo, seoInfo } = useSiteSettings();
    const language = useLanguageStore((s) => s.language);
    const [availableItems, setAvailableItems] = useState<CatalogItemSummaryDto[]>([]);

    useEffect(() => {
        let isMounted = true;
        CatalogService.getPublicCatalog({ pageSize: 20 })
            .then((res: { items: CatalogItemSummaryDto[] }) => {
                if (isMounted && res.items && res.items.length > 0) {
                    setAvailableItems(res.items);
                }
            })
            .catch(() => {});
        return () => { isMounted = false; };
    }, [language]);

    // Form state
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [submissionType, setSubmissionType] = useState<SubmissionType>(SubmissionType.GeneralInquiry);
    const [buildingName, setBuildingName] = useState('Enterprise Platform Solution');
    const [typologyInterest, setTypologyInterest] = useState('Standard');
    const [message, setMessage] = useState('');
    
    // File upload state
    const [uploadedFiles, setUploadedFiles] = useState<UploadedFileState[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    // Submission status
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (file.size > 10 * 1024 * 1024) {
                    setUploadError(`The file ${file.name} exceeds the 10 MB limit.`);
                    continue;
                }
                const result = await visitorSubmissionService.uploadMedia(file);
                setUploadedFiles(prev => [...prev, { id: result.id, name: result.fileName, size: file.size }]);
            }
        } catch {
            setUploadError('Error uploading attachment. Permitted formats: PDF, DOCX, JPG, PNG.');
        } finally {
            setIsUploading(false);
            e.target.value = '';
        }
    };

    const handleRemoveFile = (fileId: string) => {
        setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);

        if (!fullName.trim() || !phone.trim()) {
            setErrorMessage('Please provide your full name and a contact number.');
            return;
        }

        setIsSubmitting(true);

        try {
            await visitorSubmissionService.create({
                fullName: fullName.trim(),
                phone: phone.trim(),
                email: email.trim() || undefined,
                buildingName: buildingName || undefined,
                typologyInterest: typologyInterest || undefined,
                message: message.trim() || undefined,
                type: submissionType,
                mediaAssetIds: uploadedFiles.length > 0 ? uploadedFiles.map(f => f.id) : undefined,
            });

            setIsSuccess(true);
            trackMetaLead({ content_name: `Contact Web - ${buildingName || 'General'} (${submissionType})` });
        } catch {
            setErrorMessage('An error occurred while transmitting your request. Please try again or contact us directly.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground font-sans selection:bg-secondary/30 selection:text-secondary-foreground pb-24">
            <SeoHelmet
                meta={seoConfig.contact({
                    brandName: companyInfo.name,
                    baseUrl: seoInfo.baseUrl,
                    customTitle: seoInfo.routes.contactTitle,
                    customDescription: seoInfo.routes.contactDesc,
                    globalKeywords: seoInfo.globalKeywords,
                    googleVerification: seoInfo.googleVerification,
                })}
            />

            {/* 1. Cinematic Header */}
            <ContactHero />

            {/* 2. Main Grid: Info (5 cols) & Form (7 cols) */}
            <div className="max-w-[1600px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 pt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                
                {/* LEFT COLUMN: Coordinates & Compliance (5 cols) */}
                <div className="lg:col-span-5">
                    <ContactShowroomCard companyInfo={companyInfo} />
                </div>

                {/* RIGHT COLUMN: Interactive Form (7 cols) */}
                <div className="lg:col-span-7">
                    <div className="bg-surface-raised border border-border/50 rounded-3xl p-6 sm:p-8 md:p-10 shadow-lg relative">
                        {isSuccess ? (
                            <div className="py-12 text-center space-y-4 animate-fade-in">
                                <div className="w-16 h-16 rounded-full bg-secondary/15 text-secondary flex items-center justify-center mx-auto border border-secondary/30 shadow-glow">
                                    <CheckCircle2 className="w-8 h-8" />
                                </div>
                                <h3 className="text-2xl font-serif font-bold text-foreground">
                                    {t('contactPage.successTitle', 'Inquiry Transmitted Successfully')}
                                </h3>
                                <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
                                    {t('contactPage.successDesc', 'Thank you for your submission. Our advisory team has received your information and will respond promptly.')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsSuccess(false);
                                        setFullName('');
                                        setPhone('');
                                        setEmail('');
                                        setMessage('');
                                        setUploadedFiles([]);
                                    }}
                                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow mt-4 cursor-pointer"
                                >
                                    {t('contactPage.sendAnother', 'Send another inquiry')}
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <h2 className="text-2xl font-serif font-bold text-foreground mb-1.5">
                                        {t('contactPage.formHeading', 'Advisory Consultation & Document Submission')}
                                    </h2>
                                    <p className="text-xs text-muted-foreground font-light leading-relaxed">
                                        {t('contactPage.formDescription', 'Complete the fields below. You may optionally attach architectural specifications, RFPs, or supporting documents.')}
                                    </p>
                                </div>

                                {errorMessage && (
                                    <div className="p-3.5 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 text-xs flex items-center gap-2">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>{errorMessage}</span>
                                    </div>
                                )}

                                {/* Submission Type Selector */}
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 font-mono">
                                        {t('contactPage.inquiryNature', 'Nature of Inquiry')}
                                    </label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {[
                                            { type: SubmissionType.GeneralInquiry, label: t('contactPage.typeGeneral', 'General Info') },
                                            { type: SubmissionType.PrivateTour, label: t('contactPage.typeDemo', 'Technical Demo') },
                                            { type: SubmissionType.Partnership, label: t('contactPage.typePartnership', 'Partnership') },
                                            { type: SubmissionType.JobApplication, label: t('contactPage.typeCareers', 'Careers / CV') },
                                        ].map(item => (
                                            <button
                                                key={item.type}
                                                type="button"
                                                onClick={() => setSubmissionType(item.type)}
                                                className={`py-2.5 px-3 text-xs font-semibold rounded-xl border transition-all text-center cursor-pointer ${
                                                    submissionType === item.type
                                                        ? 'bg-secondary text-primary-foreground border-secondary font-bold shadow-sm'
                                                        : 'bg-surface border-border/40 text-foreground hover:border-secondary/40'
                                                }`}
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Identity Fields */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-muted-foreground mb-1">
                                            {t('contact.fullName', 'Full Name')} <span className="text-destructive">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={fullName}
                                            onChange={e => setFullName(e.target.value)}
                                            placeholder={t('contactPage.namePlaceholder', 'Jane Doe')}
                                            className="w-full px-4 py-2.5 text-sm bg-surface border border-border/50 rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/40 transition-colors"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-muted-foreground mb-1">
                                            {t('contactPage.phoneWhatsapp', 'Phone / WhatsApp')} <span className="text-destructive">*</span>
                                        </label>
                                        <input
                                            type="tel"
                                            required
                                            value={phone}
                                            onChange={e => setPhone(e.target.value)}
                                            placeholder="+1 (555) 000-0000"
                                            className="w-full px-4 py-2.5 text-sm bg-surface border border-border/50 rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/40 transition-colors"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-muted-foreground mb-1">
                                            {t('contact.email', 'Email Address')}
                                        </label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={e => setEmail(e.target.value)}
                                            placeholder={t('contactPage.emailPlaceholder', 'contact@company.com')}
                                            className="w-full px-4 py-2.5 text-sm bg-surface border border-border/50 rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/40 transition-colors"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-muted-foreground mb-1">
                                            {t('contactPage.solutionOfInterest', 'Solution of Interest')}
                                        </label>
                                        <select
                                            value={buildingName}
                                            onChange={e => setBuildingName(e.target.value)}
                                            className="w-full px-4 py-2.5 text-sm bg-surface border border-border/50 rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/40 transition-colors cursor-pointer"
                                        >
                                            {availableItems.length > 0 ? (
                                                availableItems.map(p => (
                                                    <option key={p.id} value={p.name}>
                                                        {p.name} ({p.location || t('catalogPage.globalZone', 'Global Zone')})
                                                    </option>
                                                ))
                                            ) : (
                                                <option value="Enterprise Platform Solution">{t('contactPage.defaultSolutionOption', 'Enterprise Platform Solution')}</option>
                                            )}
                                            <option value="Custom Project">{t('contactPage.customOption', 'Custom Architecture / Other')}</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5 font-mono">
                                        {t('contactPage.specTier', 'Specification Tier')}
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            { id: 'Standard', label: t('contactPage.tierStandard', 'Standard') },
                                            { id: 'Premium', label: t('contactPage.tierPremium', 'Premium') },
                                            { id: 'Enterprise', label: t('contactPage.tierEnterprise', 'Enterprise') },
                                            { id: 'Custom Architecture', label: t('contactPage.tierCustom', 'Custom Architecture') }
                                        ].map(tier => (
                                            <button
                                                key={tier.id}
                                                type="button"
                                                onClick={() => setTypologyInterest(tier.id)}
                                                className={`px-3.5 py-1.5 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                                                    typologyInterest === tier.id
                                                        ? 'bg-secondary text-primary-foreground border-secondary font-bold shadow-sm'
                                                        : 'bg-surface border-border/40 text-muted-foreground hover:text-foreground hover:border-secondary/40'
                                                }`}
                                            >
                                                {tier.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">
                                        {t('contactPage.messageScope', 'Message / Technical Scope')}
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={message}
                                        onChange={e => setMessage(e.target.value)}
                                        placeholder={t('contactPage.messagePlaceholder', 'Detail your requirements, project timelines, or specific questions...')}
                                        className="w-full px-4 py-2.5 text-sm bg-surface border border-border/50 rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/40 transition-colors"
                                    />
                                </div>

                                {/* Attachment Dropzone */}
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1 font-mono">
                                        {t('contactPage.attachmentsLabel', 'Attachments (Specifications, RFPs, CVs)')}
                                    </label>
                                    <div className="border-2 border-dashed border-border/50 rounded-2xl p-4 text-center hover:border-secondary/60 transition-colors bg-surface/50">
                                        <input
                                            type="file"
                                            id="contact-file-upload"
                                            multiple
                                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                                            onChange={handleFileUpload}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="contact-file-upload"
                                            className="cursor-pointer flex flex-col items-center justify-center gap-1.5"
                                        >
                                            <Upload className="w-5 h-5 text-secondary" />
                                            <span className="text-xs font-semibold text-foreground">
                                                {isUploading ? t('contactPage.uploadingAttachment', 'Uploading attachment...') : t('contactPage.clickOrDrop', 'Click to select a file or drag and drop')}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground font-mono">
                                                {t('contactPage.allowedFormats', 'PDF, DOCX, JPG, PNG up to 10 MB')}
                                            </span>
                                        </label>
                                    </div>

                                    {uploadError && (
                                        <p className="text-xs text-destructive mt-1.5">{uploadError}</p>
                                    )}

                                    {uploadedFiles.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            {uploadedFiles.map(file => (
                                                <div
                                                    key={file.id}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-border/40 text-xs"
                                                >
                                                    <FileText className="w-3.5 h-3.5 text-secondary" />
                                                    <span className="font-medium text-foreground max-w-[150px] truncate">
                                                        {file.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveFile(file.id)}
                                                        className="text-muted-foreground hover:text-destructive transition-colors ml-1 cursor-pointer"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting || isUploading}
                                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-secondary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow disabled:opacity-50 cursor-pointer"
                                >
                                    {isSubmitting ? (
                                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <Send className="w-4 h-4" />
                                    )}
                                    {t('contactPage.submitInquiry', 'Submit Inquiry')}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
