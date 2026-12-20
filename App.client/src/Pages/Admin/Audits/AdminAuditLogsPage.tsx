import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ShieldCheck,
    ShieldAlert,
    Database,
    Trash2,
    CheckCircle2,
    Loader2,
    Lock
} from 'lucide-react';
import { AuditService } from '@/features/audit/audit.service';
import type { LedgerVerificationResult, PurgeAuditsResult } from '@/types/audit.types';
import { AuditPurgeModal } from '@/components/audits/AuditPurgeModal';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import PermissionGuard from '@/components/guards/PermissionGuard';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { formatLocalizedDateTime } from '@/utils/formatDate';
import { SecurityLedgerSubTab } from './Components/SecurityLedgerSubTab';
import { DataLedgerSubTab } from './Components/DataLedgerSubTab';

export const AdminAuditLogsPage: React.FC = () => {
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);
    const canPurge =
        (user?.roles?.includes('Admin') ?? false) ||
        (user?.permissions?.includes('Permissions.Audits.Delete') ?? false);

    const [activeTab, setActiveTab] = useState<'security' | 'data'>('security');
    const [verifying, setVerifying] = useState(false);
    const [verificationResult, setVerificationResult] = useState<LedgerVerificationResult | null>(null);
    const [verifyError, setVerifyError] = useState<string | null>(null);

    const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
    const [purgeSuccessMessage, setPurgeSuccessMessage] = useState<string | null>(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleTabChange = (tab: 'security' | 'data') => {
        setActiveTab(tab);
        setVerificationResult(null);
        setVerifyError(null);
    };

    const handleVerifyChain = async () => {
        setVerifying(true);
        setVerifyError(null);
        try {
            const res =
                activeTab === 'security'
                    ? await AuditService.verifySecurityLedger()
                    : await AuditService.verifyDataLedger();
            setVerificationResult(res);
        } catch (err: unknown) {
            setVerifyError(err instanceof Error ? err.message : t('common.error', 'Verification failed.'));
        } finally {
            setVerifying(false);
        }
    };

    const handlePurgeSuccess = (result: PurgeAuditsResult) => {
        setPurgeSuccessMessage(result.message);
        setVerificationResult(null);
        setRefreshTrigger((prev) => prev + 1);
        setTimeout(() => setPurgeSuccessMessage(null), 5000);
    };

    return (
        <PermissionGuard
            requiredPermissions={['Permissions.Audits.View']}
            fallback={
                <div className="p-12 text-center text-destructive font-medium bg-card border border-border-subtle rounded-2xl max-w-xl mx-auto my-12 shadow-sm">
                    {t('adminSettings.accessDenied', 'Access denied: insufficient permissions.')}
                </div>
            }
        >
            <SeoHelmet meta={seoConfig.auditLogs()} />

            <div className="space-y-6 animate-fadeIn">
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-border-subtle">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-secondary font-mono mb-1">
                            <Lock className="w-3.5 h-3.5" />
                            {t('auditLedger.eyebrow')}
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-text-heading tracking-tight">
                            {t('auditLedger.title')}
                        </h1>
                        <p className="text-sm text-text-caption mt-1">
                            {t('auditLedger.subtitle')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            onClick={handleVerifyChain}
                            disabled={verifying}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer disabled:opacity-50"
                        >
                            {verifying ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <ShieldCheck className="w-4 h-4" />
                            )}
                            <span>{verifying ? t('auditLedger.verifying') : t('auditLedger.verifyChainBtn')}</span>
                        </button>

                        {canPurge && activeTab === 'data' && (
                            <button
                                type="button"
                                onClick={() => setIsPurgeModalOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-all cursor-pointer"
                            >
                                <Trash2 className="w-4 h-4" />
                                <span>{t('auditLedger.purgeBtn')}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Purge Feedback */}
                {purgeSuccessMessage && (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{purgeSuccessMessage}</span>
                    </div>
                )}

                {verifyError && (
                    <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>{verifyError}</span>
                    </div>
                )}

                {/* Cryptographic Verification Banner */}
                {verificationResult && (
                    <div
                        className={`p-5 rounded-2xl border shadow-sm space-y-2 ${
                            verificationResult.isValid
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                                : 'bg-destructive/10 border-destructive/30 text-destructive'
                        }`}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-bold text-sm">
                                {verificationResult.isValid ? (
                                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                    <ShieldAlert className="w-5 h-5" />
                                )}
                                <span>
                                    {verificationResult.isValid
                                        ? t('auditLedger.verifiedBannerTitle', { count: verificationResult.totalEntries })
                                        : t('auditLedger.brokenBannerTitle', { seq: verificationResult.brokenSequenceNumber ?? '?' })}
                                </span>
                            </div>
                            <span className="text-[11px] font-mono opacity-80">
                                {t('auditLedger.verifiedAtLabel')}: {formatLocalizedDateTime(verificationResult.verifiedAt)}
                            </span>
                        </div>
                        {verificationResult.reason && (
                            <p className="text-xs font-medium">{verificationResult.reason}</p>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
                            <div className="truncate bg-surface/60 px-3 py-1.5 rounded-lg border border-border-subtle">
                                <span className="opacity-70">{t('auditLedger.genesisLabel')}: </span>
                                <span>{verificationResult.genesisHash}</span>
                            </div>
                            <div className="truncate bg-surface/60 px-3 py-1.5 rounded-lg border border-border-subtle">
                                <span className="opacity-70">{t('auditLedger.latestHashLabel')}: </span>
                                <span>{verificationResult.latestHash || '—'}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Dual-Ledger Sub-Navigation */}
                <div className="inline-flex p-1 rounded-2xl bg-surface-raised border border-border-subtle text-xs font-bold">
                    <button
                        type="button"
                        onClick={() => handleTabChange('security')}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                            activeTab === 'security'
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-text-caption hover:text-text-heading'
                        }`}
                    >
                        <ShieldCheck className="w-4 h-4" />
                        <span>{t('auditLedger.securityTab')}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('data')}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                            activeTab === 'data'
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-text-caption hover:text-text-heading'
                        }`}
                    >
                        <Database className="w-4 h-4" />
                        <span>{t('auditLedger.dataTab')}</span>
                    </button>
                </div>

                {/* Active Sub-Tab */}
                {activeTab === 'security' ? (
                    <SecurityLedgerSubTab refreshTrigger={refreshTrigger} />
                ) : (
                    <DataLedgerSubTab refreshTrigger={refreshTrigger} />
                )}

                {/* Purge Modal */}
                <AuditPurgeModal
                    isOpen={isPurgeModalOpen}
                    onClose={() => setIsPurgeModalOpen(false)}
                    onPurgeSuccess={handlePurgeSuccess}
                />
            </div>
        </PermissionGuard>
    );
};

export default AdminAuditLogsPage;
