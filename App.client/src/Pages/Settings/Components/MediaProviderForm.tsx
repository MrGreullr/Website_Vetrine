import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    HardDrive,
    Server,
    UploadCloud,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Save,
    Activity,
    Eye,
    EyeOff,
    Check
} from 'lucide-react';
import type { StorageProvider, StorageProviderConfig } from '@/types/settings.types';
import { SettingsService } from '@/features/settings/settings.service';

export interface MediaProviderFormProps {
    onSubmit?: (config: StorageProviderConfig) => Promise<void>;
}

export const MediaProviderForm = ({ onSubmit }: MediaProviderFormProps) => {
    const { t } = useTranslation();
    const [selectedProvider, setSelectedProvider] = useState<StorageProvider>('Local');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
    const [showSecrets, setShowSecrets] = useState(false);

    // Form inputs state
    const [azureConn, setAzureConn] = useState('');
    const [azureContainer, setAzureContainer] = useState('app-uploads');
    const [s3AccessKey, setS3AccessKey] = useState('');
    const [s3SecretKey, setS3SecretKey] = useState('');
    const [s3Bucket, setS3Bucket] = useState('app-uploads');
    const [s3Region, setS3Region] = useState('us-east-1');
    const [s3ServiceUrl, setS3ServiceUrl] = useState('');

    // Readiness indicators from server
    const [azureConfigured, setAzureConfigured] = useState(false);
    const [s3Configured, setS3Configured] = useState(false);

    const loadProviderInfo = async () => {
        try {
            const info = await SettingsService.getMediaProviderInfo();
            setSelectedProvider(info.activeProvider);
            setAzureConn(info.azureConnectionString || '');
            setAzureContainer(info.azureContainerName || 'app-uploads');
            setS3AccessKey(info.s3AccessKey || '');
            setS3SecretKey(info.s3SecretKey || '');
            setS3Bucket(info.s3BucketName || 'app-uploads');
            setS3Region(info.s3Region || 'us-east-1');
            setS3ServiceUrl(info.s3ServiceUrl || '');
            setAzureConfigured(info.azureConfigured);
            setS3Configured(info.s3Configured);
        } catch (error) {
            console.error("Failed to fetch media provider info:", error);
            const fallback = await SettingsService.getActiveMediaProvider().catch(() => 'Local' as StorageProvider);
            setSelectedProvider(fallback);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        let isMounted = true;
        const init = async () => {
            if (isMounted) {
                await loadProviderInfo();
            }
        };
        void init();
        return () => {
            isMounted = false;
        };
    }, []);

    const handleProviderChange = (newProvider: StorageProvider) => {
        setSelectedProvider(newProvider);
        setTestResult(null);
        setStatus(null);
    };

    const getCurrentPayload = (): StorageProviderConfig => ({
        providerName: selectedProvider,
        azureConnectionString: azureConn,
        azureContainerName: azureContainer,
        s3AccessKey: s3AccessKey,
        s3SecretKey: s3SecretKey,
        s3BucketName: s3Bucket,
        s3Region: s3Region,
        s3ServiceUrl: s3ServiceUrl
    });

    const handleTestConnectivity = async () => {
        setIsTesting(true);
        setTestResult(null);
        try {
            const payload = getCurrentPayload();
            const res = await SettingsService.testMediaProvider(payload);
            setTestResult({
                success: res.success,
                message: res.message
            });
        } catch (error) {
            const err = error as { response?: { data?: { message?: string } } };
            setTestResult({
                success: false,
                message: err?.response?.data?.message || t('adminSettings.storageForm.testError')
            });
        } finally {
            setIsTesting(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setStatus(null);
        try {
            const payload = getCurrentPayload();
            if (onSubmit) {
                await onSubmit(payload);
            } else {
                await SettingsService.updateMediaProvider(payload);
            }
            setStatus({
                type: 'success',
                message: t('adminSettings.storageForm.savedSuccess', { provider: selectedProvider })
            });
            await loadProviderInfo();
        } catch (error) {
            const err = error as { response?: { data?: { message?: string } } };
            setStatus({
                type: 'error',
                message: err?.response?.data?.message || t('adminSettings.storageForm.saveError')
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const providers: {
        id: StorageProvider;
        name: string;
        icon: React.FC<React.SVGProps<SVGSVGElement>>;
        tagline: string;
        description: string;
        isReady: boolean;
    }[] = [
        {
            id: 'Local',
            name: t('adminSettings.storageForm.local.name'),
            icon: HardDrive,
            tagline: t('adminSettings.storageForm.local.tagline'),
            description: t('adminSettings.storageForm.local.desc'),
            isReady: true
        },
        {
            id: 'Azure',
            name: t('adminSettings.storageForm.azure.name'),
            icon: Server,
            tagline: t('adminSettings.storageForm.azure.tagline'),
            description: t('adminSettings.storageForm.azure.desc'),
            isReady: azureConfigured || !!azureConn
        },
        {
            id: 'S3',
            name: t('adminSettings.storageForm.s3.name'),
            icon: UploadCloud,
            tagline: t('adminSettings.storageForm.s3.tagline'),
            description: t('adminSettings.storageForm.s3.desc'),
            isReady: s3Configured || (!!s3AccessKey && !!s3SecretKey)
        },
    ];

    if (isLoading) {
        return (
            <div className="rounded-2xl border border-border-subtle bg-surface-raised shadow-md p-12 flex justify-center items-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
        );
    }

    return (
        <div className="rounded-2xl border border-border-subtle bg-surface-raised shadow-md overflow-hidden animate-slide-up">
            <form onSubmit={handleSubmit}>
                {/* Header */}
                <div className="flex flex-col space-y-1.5 p-6 border-b border-border-subtle bg-surface-sunken/30">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h3 className="font-heading font-bold text-text-heading text-xl tracking-tight">
                                {t('adminSettings.storageForm.title')}
                            </h3>
                            <p className="text-sm text-text-caption mt-1">
                                {t('adminSettings.storageForm.subtitle')}
                            </p>
                        </div>

                        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#e0ddd5] text-primary border border-primary/20 text-xs font-semibold shrink-0">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            {t('adminSettings.storageForm.activeBadge', { provider: selectedProvider })}
                        </div>
                    </div>
                </div>

                <div className="p-6 space-y-6">
                    {/* Providers Selection Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {providers.map((p) => {
                            const Icon = p.icon;
                            const isSelected = selectedProvider === p.id;
                            return (
                                <button
                                    type="button"
                                    key={p.id}
                                    onClick={() => handleProviderChange(p.id)}
                                    className={`relative flex flex-col text-left p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer ${isSelected
                                        ? 'border-primary bg-primary/5 text-text-heading shadow-md ring-1 ring-primary/20'
                                        : 'border-border-subtle hover:border-border-strong hover:bg-state-hover text-text-body'
                                        }`}
                                >
                                    <div className="flex items-center justify-between w-full mb-3">
                                        <div className={`p-2.5 rounded-lg ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        {isSelected && (
                                            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider animate-fade-in">
                                                <Check className="w-3 h-3" /> {t('adminSettings.storageForm.selected')}
                                            </div>
                                        )}
                                    </div>

                                    <span className="font-heading font-bold text-base text-text-heading">{p.name}</span>
                                    <span className="text-[11px] font-medium text-primary mt-0.5">{p.tagline}</span>
                                    <p className="text-xs mt-2 text-text-caption leading-relaxed line-clamp-2">{p.description}</p>

                                    <div className="mt-4 pt-3 border-t border-border-subtle/60 flex items-center justify-between text-[11px]">
                                        <span className={`inline-flex items-center gap-1 font-semibold ${p.isReady ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                            {p.isReady ? (
                                                <><CheckCircle2 className="w-3.5 h-3.5" /> {t('adminSettings.storageForm.ready')}</>
                                            ) : (
                                                <><AlertCircle className="w-3.5 h-3.5" /> {t('adminSettings.storageForm.configRequired')}</>
                                            )}
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Dedicated Configuration Form Section for the Selected Provider */}
                    <div className="rounded-xl border border-border-subtle bg-surface-sunken/20 p-5 space-y-4 animate-fade-in">
                        <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold uppercase tracking-wider text-text-heading flex items-center gap-2">
                                {selectedProvider === 'Local'
                                    ? t('adminSettings.storageForm.settingsForLocal', 'Settings for Local Storage')
                                    : selectedProvider === 'Azure'
                                        ? t('adminSettings.storageForm.settingsForAzure', 'Settings for Microsoft Azure')
                                        : t('adminSettings.storageForm.settingsForS3', 'Settings for Amazon S3 / R2')}
                            </h4>

                            {(selectedProvider === 'Azure' || selectedProvider === 'S3') && (
                                <button
                                    type="button"
                                    onClick={() => setShowSecrets(!showSecrets)}
                                    className="flex items-center gap-1.5 text-xs text-text-caption hover:text-text-heading transition-colors"
                                >
                                    {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    {showSecrets ? t('adminSettings.storageForm.hideKeys', 'Hide keys') : t('adminSettings.storageForm.showKeys', 'Show keys')}
                                </button>
                            )}
                        </div>

                        {/* Local Storage Fields */}
                        {selectedProvider === 'Local' && (
                            <div className="space-y-3">
                                <p className="text-xs text-text-caption leading-relaxed">
                                    {t('adminSettings.storageForm.localInfo', 'Files are stored directly on the host server running the application. This option requires no cloud subscription.')}
                                </p>
                                <div className="p-3.5 rounded-lg border border-border-subtle bg-background/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                    <span className="font-medium text-text-heading">{t('adminSettings.storageForm.localDirLabel', 'Server storage directory:')}</span>
                                    <span className="font-mono text-muted-foreground bg-muted px-2 py-1 rounded">StagingTemp / App_Data / uploads</span>
                                </div>
                            </div>
                        )}

                        {/* Azure Blob Storage Fields */}
                        {selectedProvider === 'Azure' && (
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                        {t('adminSettings.storageForm.azureConnLabel', 'Azure Connection String')} <span className="text-destructive">*</span>
                                    </label>
                                    <input
                                        type={showSecrets ? 'text' : 'password'}
                                        value={azureConn}
                                        onChange={(e) => setAzureConn(e.target.value)}
                                        placeholder="DefaultEndpointsProtocol=https;AccountName=myaccount;AccountKey=...;EndpointSuffix=core.windows.net"
                                        className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    />
                                    <p className="text-[11px] text-text-caption mt-1">
                                        {t('adminSettings.storageForm.azureConnHint', 'Available in Azure Portal > Storage Account > Access Keys.')}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                        {t('adminSettings.storageForm.azureContainerLabel', 'Container Name')} <span className="text-destructive">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={azureContainer}
                                        onChange={(e) => setAzureContainer(e.target.value)}
                                        placeholder="app-uploads"
                                        className="w-full px-3.5 py-2 text-xs rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    />
                                    <p className="text-[11px] text-text-caption mt-1">
                                        {t('adminSettings.storageForm.azureContainerHint', 'The container will be created automatically if it does not exist yet.')}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* S3 / Cloudflare R2 Storage Fields */}
                        {selectedProvider === 'S3' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                            {t('adminSettings.storageForm.s3AccessKeyLabel', 'Access Key ID')} <span className="text-destructive">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={s3AccessKey}
                                            onChange={(e) => setS3AccessKey(e.target.value)}
                                            placeholder="AKIAIOSFODNN7EXAMPLE"
                                            className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                            {t('adminSettings.storageForm.s3SecretKeyLabel', 'Secret Access Key')} <span className="text-destructive">*</span>
                                        </label>
                                        <input
                                            type={showSecrets ? 'text' : 'password'}
                                            value={s3SecretKey}
                                            onChange={(e) => setS3SecretKey(e.target.value)}
                                            placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                                            className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                            {t('adminSettings.storageForm.s3BucketLabel', 'Bucket Name')} <span className="text-destructive">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={s3Bucket}
                                            onChange={(e) => setS3Bucket(e.target.value)}
                                            placeholder="app-uploads"
                                            className="w-full px-3.5 py-2 text-xs rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                            {t('adminSettings.storageForm.s3RegionLabel', 'AWS / S3 Region')} <span className="text-destructive">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={s3Region}
                                            onChange={(e) => setS3Region(e.target.value)}
                                            placeholder="us-east-1, eu-west-3, auto"
                                            className="w-full px-3.5 py-2 text-xs rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-text-heading mb-1.5">
                                        {t('adminSettings.storageForm.s3EndpointLabel', 'Custom Endpoint URL (Optional - required for Cloudflare R2 or MinIO)')}
                                    </label>
                                    <input
                                        type="text"
                                        value={s3ServiceUrl}
                                        onChange={(e) => setS3ServiceUrl(e.target.value)}
                                        placeholder="https://<account_id>.r2.cloudflarestorage.com"
                                        className="w-full px-3.5 py-2 text-xs font-mono rounded-lg border border-border-subtle bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    />
                                    <p className="text-[11px] text-text-caption mt-1">
                                        {t('adminSettings.storageForm.s3EndpointHint', 'Leave blank for official Amazon S3. Enter the full S3 URL for Cloudflare R2, MinIO, or DigitalOcean Spaces.')}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Connectivity Simulation Test Result Banner */}
                    {testResult && (
                        <div className={`p-4 rounded-xl flex items-start gap-3 animate-fade-in border ${testResult.success
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                            }`}>
                            {testResult.success ? (
                                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                            )}
                            <div>
                                <p className="text-sm font-bold">
                                    {testResult.success
                                        ? t('adminSettings.storageForm.diagSuccess', 'Connectivity diagnostic succeeded')
                                        : t('adminSettings.storageForm.diagRequired', 'Configuration diagnostic required')}
                                </p>
                                <p className="text-xs mt-0.5 opacity-90 leading-relaxed">{testResult.message}</p>
                            </div>
                        </div>
                    )}

                    {/* Save feedback banner */}
                    {status && (
                        <div className={`p-4 rounded-xl flex items-center gap-3 animate-fade-in border ${status.type === 'success'
                            ? 'bg-success/10 text-success border-success/20'
                            : 'bg-destructive/10 text-destructive border-destructive/20'
                            }`}>
                            {status.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                            <p className="text-sm font-medium">{status.message}</p>
                        </div>
                    )}
                </div>

                {/* Footer Controls */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-6 bg-surface-sunken/50 border-t border-border-subtle">
                    <button
                        type="button"
                        onClick={handleTestConnectivity}
                        disabled={isTesting || isSubmitting}
                        className="w-full sm:w-auto px-4 py-2.5 text-sm font-semibold rounded-lg transition-all border border-border-subtle hover:bg-state-hover text-text-heading flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                        {isTesting ? (
                            <><Loader2 className="w-4 h-4 animate-spin text-primary" /> {t('adminSettings.storageForm.testing')}</>
                        ) : (
                            <><Activity className="w-4 h-4 text-primary" /> {t('adminSettings.storageForm.testBtn')}</>
                        )}
                    </button>

                    <button
                        type="submit"
                        disabled={isSubmitting || isTesting}
                        className="w-full sm:w-auto px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider shadow-sm hover:shadow-md flex items-center justify-center gap-2 disabled:opacity-60 border border-primary-foreground/20 cursor-pointer"
                    >
                        {isSubmitting ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {t('adminSettings.storageForm.saving')}</>
                        ) : (
                            <><Save className="w-4 h-4 mr-2" /> {t('adminSettings.storageForm.saveBtn')}</>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};