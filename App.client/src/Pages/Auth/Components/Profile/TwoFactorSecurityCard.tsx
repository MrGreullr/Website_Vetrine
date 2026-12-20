import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
    ShieldCheck,
    ShieldAlert,
    Copy,
    Check,
    Download,
    RefreshCw,
    Loader2,
    X,
    KeyRound
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/features/authentication/API/authAPI';
import type { TwoFactorSetupResponse } from '@/types/AuthTypes';

interface TwoFactorSecurityCardProps {
    twoFactorEnabled: boolean;
    onStatusChanged: () => void;
    onNotify: (msg: string) => void;
    onError: (msg: string) => void;
}

export const TwoFactorSecurityCard: React.FC<TwoFactorSecurityCardProps> = ({
    twoFactorEnabled,
    onStatusChanged,
    onNotify,
    onError
}) => {
    const { t } = useTranslation();
    const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
    const [loadingSetup, setLoadingSetup] = useState(false);
    const [verificationCode, setVerificationCode] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [copiedKey, setCopiedKey] = useState(false);

    // Recovery codes modal
    const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
    const [copiedCodes, setCopiedCodes] = useState(false);

    // Disable / Regenerate modal
    const [actionModal, setActionModal] = useState<'disable' | 'regenerate' | null>(null);
    const [actionCode, setActionCode] = useState('');

    const handleStartSetup = async () => {
        setLoadingSetup(true);
        try {
            const data = await authApi.setupTwoFactor();
            setSetupData(data);
            setVerificationCode('');
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to initialize 2FA setup.'));
        } finally {
            setLoadingSetup(false);
        }
    };

    const handleEnable = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!verificationCode.trim()) return;
        setSubmitting(true);
        try {
            const res = await authApi.enableTwoFactor(verificationCode.trim());
            setSetupData(null);
            setVerificationCode('');
            setRecoveryCodes(res.recoveryCodes);
            onNotify(t('profileSecurity.twoFactor.enabledSuccess'));
            onStatusChanged();
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('auth.twoFactor.invalidCode'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleActionSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!actionCode.trim() || !actionModal) return;
        setSubmitting(true);
        try {
            if (actionModal === 'disable') {
                await authApi.disableTwoFactor(actionCode.trim());
                setActionModal(null);
                setActionCode('');
                onStatusChanged();
            } else {
                const res = await authApi.regenerateRecoveryCodes(actionCode.trim());
                setActionModal(null);
                setActionCode('');
                setRecoveryCodes(res.recoveryCodes);
            }
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('auth.twoFactor.invalidCode'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleCopyKey = async () => {
        if (!setupData) return;
        await navigator.clipboard.writeText(setupData.formattedKey || setupData.sharedKey);
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
    };

    const handleCopyCodes = async () => {
        if (!recoveryCodes) return;
        await navigator.clipboard.writeText(recoveryCodes.join('\n'));
        setCopiedCodes(true);
        setTimeout(() => setCopiedCodes(false), 2000);
    };

    const handleDownloadCodes = () => {
        if (!recoveryCodes) return;
        const blob = new Blob([recoveryCodes.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = '2fa-recovery-codes.txt';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="bg-surface-raised border border-border-subtle rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl border ${
                        twoFactorEnabled
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                    }`}>
                        {twoFactorEnabled ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-heading font-bold text-text-heading">
                                {t('profileSecurity.twoFactor.title')}
                            </h3>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                twoFactorEnabled
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                                    : 'bg-muted text-text-caption border border-border-subtle'
                            }`}>
                                {twoFactorEnabled ? t('profileSecurity.twoFactor.statusEnabled') : t('profileSecurity.twoFactor.statusDisabled')}
                            </span>
                        </div>
                        <p className="text-xs text-text-caption mt-1">
                            {t('profileSecurity.twoFactor.subtitle')}
                        </p>
                    </div>
                </div>

                {!twoFactorEnabled && !setupData && (
                    <button
                        type="button"
                        onClick={handleStartSetup}
                        disabled={loadingSetup}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                        {loadingSetup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{t('profileSecurity.twoFactor.setupBtn')}</span>
                    </button>
                )}

                {twoFactorEnabled && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => { setActionModal('regenerate'); setActionCode(''); }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body transition-colors cursor-pointer"
                        >
                            <RefreshCw className="w-3.5 h-3.5 text-secondary" />
                            <span>{t('profileSecurity.twoFactor.regenerateCodesBtn')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => { setActionModal('disable'); setActionCode(''); }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-colors cursor-pointer"
                        >
                            <span>{t('profileSecurity.twoFactor.disableBtn')}</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Setup Flow */}
            {setupData && !twoFactorEnabled && (
                <div className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-5 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="space-y-3">
                            <h4 className="text-sm font-bold text-text-heading">{t('profileSecurity.twoFactor.step1Title')}</h4>
                            <p className="text-xs text-text-caption leading-relaxed">{t('profileSecurity.twoFactor.step1Desc')}</p>
                            <div className="space-y-1.5">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-text-caption">
                                    {t('profileSecurity.twoFactor.manualKeyLabel')}
                                </div>
                                <div className="flex items-center gap-2">
                                    <code className="flex-1 px-3 py-2 rounded-lg bg-surface-sunken border border-border-subtle font-mono text-xs text-text-heading break-all">
                                        {setupData.formattedKey || setupData.sharedKey}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={handleCopyKey}
                                        className="p-2 rounded-lg bg-surface-raised border border-border-subtle hover:bg-state-hover text-text-body cursor-pointer"
                                    >
                                        {copiedKey ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <div className="p-4 rounded-2xl bg-white border border-border-subtle shadow-sm">
                                <QRCodeSVG value={setupData.authenticatorUri} size={160} level="M" />
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleEnable} className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                        <div className="flex-1 space-y-1.5">
                            <label className="text-xs font-bold text-text-heading">
                                {t('profileSecurity.twoFactor.step2Title')}
                            </label>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={8}
                                placeholder="000000"
                                value={verificationCode}
                                onChange={(e) => setVerificationCode(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-surface-sunken border border-border-subtle font-mono text-sm tracking-widest text-text-heading focus:outline-none focus:border-secondary"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={submitting || !verificationCode.trim()}
                            className="h-10 px-5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                        >
                            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>{submitting ? t('profileSecurity.twoFactor.enabling') : t('profileSecurity.twoFactor.verifyAndEnableBtn')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSetupData(null)}
                            className="h-10 px-4 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body cursor-pointer"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                    </form>
                </div>
            )}

            {/* Recovery Codes Modal */}
            {recoveryCodes && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-surface-floating border border-border-subtle rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-5">
                        <div className="flex items-start gap-3">
                            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                <KeyRound className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-lg font-heading font-bold text-text-heading">
                                    {t('profileSecurity.twoFactor.recoveryModalTitle')}
                                </h3>
                                <p className="text-xs text-text-caption mt-1 leading-relaxed">
                                    {t('profileSecurity.twoFactor.recoveryModalDesc')}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 p-4 rounded-xl bg-surface border border-border-subtle font-mono text-xs text-text-heading">
                            {recoveryCodes.map((code) => (
                                <div key={code} className="px-3 py-1.5 rounded-lg bg-surface-sunken text-center font-bold tracking-wider">
                                    {code}
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleCopyCodes}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body cursor-pointer"
                                >
                                    {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                    <span>{t('profileSecurity.twoFactor.copyAllCodes')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownloadCodes}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-surface border border-border-subtle hover:bg-state-hover text-text-body cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>{t('profileSecurity.twoFactor.downloadCodes')}</span>
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => setRecoveryCodes(null)}
                                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                            >
                                {t('profileSecurity.twoFactor.acknowledgeSaved')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Disable / Regenerate Confirmation Modal */}
            {actionModal && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                    <form
                        onSubmit={handleActionSubmit}
                        className="bg-surface-floating border border-border-subtle rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <h3 className="text-base font-heading font-bold text-text-heading">
                                {actionModal === 'disable'
                                    ? t('profileSecurity.twoFactor.disableModalTitle')
                                    : t('profileSecurity.twoFactor.regenerateModalTitle')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setActionModal(null)}
                                className="p-1 rounded-lg text-text-caption hover:text-text-heading cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <p className="text-xs text-text-caption leading-relaxed">
                            {actionModal === 'disable'
                                ? t('profileSecurity.twoFactor.disableModalDesc')
                                : t('profileSecurity.twoFactor.regenerateModalDesc')}
                        </p>

                        <input
                            type="text"
                            autoFocus
                            placeholder="000000"
                            value={actionCode}
                            onChange={(e) => setActionCode(e.target.value)}
                            className="w-full h-11 px-3 rounded-xl bg-surface border border-border-subtle font-mono text-center text-base tracking-widest text-text-heading focus:outline-none focus:border-secondary"
                        />

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setActionModal(null)}
                                className="px-4 py-2 rounded-xl text-xs font-bold bg-surface border border-border-subtle text-text-body cursor-pointer"
                            >
                                {t('common.cancel', 'Cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={submitting || !actionCode.trim()}
                                className={`px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-50 inline-flex items-center gap-2 ${
                                    actionModal === 'disable' ? 'bg-destructive hover:bg-destructive/90' : 'bg-primary hover:bg-primary/90'
                                }`}
                            >
                                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                <span>
                                    {actionModal === 'disable'
                                        ? t('profileSecurity.twoFactor.confirmDisableBtn')
                                        : t('profileSecurity.twoFactor.confirmRegenerateBtn')}
                                </span>
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};
