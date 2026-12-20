import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, Plus, Trash2, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/features/authentication/API/authAPI';
import type { WebAuthnCredentialSummary } from '@/types/AuthTypes';
import { base64UrlToBuffer, bufferToBase64Url } from '@/utils/webauthn';
import { formatLocalizedDateTime } from '@/utils/formatDate';

interface HardwareSecurityKeyCardProps {
    bound: boolean;
    tokenName?: string;
    boundAt?: string;
    twoFactorEnabled: boolean;
    onStatusChanged: () => void;
    onNotify: (msg: string) => void;
    onError: (msg: string) => void;
}

export const HardwareSecurityKeyCard: React.FC<HardwareSecurityKeyCardProps> = ({
    twoFactorEnabled,
    onStatusChanged,
    onNotify,
    onError
}) => {
    const { t } = useTranslation();
    const [keys, setKeys] = useState<WebAuthnCredentialSummary[]>([]);
    const [loadingKeys, setLoadingKeys] = useState(true);
    const [newTokenName, setNewTokenName] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const isWebAuthnSupported =
        typeof window !== 'undefined' &&
        typeof window.PublicKeyCredential !== 'undefined' &&
        typeof navigator.credentials?.create === 'function';

    const loadKeys = useCallback(async () => {
        setLoadingKeys(true);
        try {
            const list = await authApi.getWebAuthnKeys();
            setKeys(list);
        } catch {
            // Non-blocking if user has no keys yet
        } finally {
            setLoadingKeys(false);
        }
    }, []);

    useEffect(() => {
        void loadKeys();
    }, [loadKeys]);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTokenName.trim()) return;

        if (!isWebAuthnSupported) {
            onError(t('auth.passkey.unsupported'));
            return;
        }

        setBusy(true);
        try {
            const opts = await authApi.getWebAuthnRegisterOptions();

            const credential = (await navigator.credentials.create({
                publicKey: {
                    challenge: base64UrlToBuffer(opts.challenge),
                    rp: {
                        id: opts.rpId,
                        name: opts.rpName
                    },
                    user: {
                        id: base64UrlToBuffer(opts.userId),
                        name: opts.userName,
                        displayName: opts.userDisplayName
                    },
                    pubKeyCredParams: [
                        { alg: -7, type: 'public-key' },
                        { alg: -257, type: 'public-key' }
                    ],
                    excludeCredentials: opts.excludeCredentialIds.map((id) => ({
                        id: base64UrlToBuffer(id),
                        type: 'public-key' as const
                    })),
                    authenticatorSelection: {
                        userVerification: 'preferred',
                        residentKey: 'preferred'
                    },
                    timeout: 60000,
                    attestation: 'none'
                }
            })) as PublicKeyCredential | null;

            if (!credential) {
                throw new Error(t('auth.passkey.failed'));
            }

            const response = credential.response as AuthenticatorAttestationResponse;
            const transports = typeof response.getTransports === 'function'
                ? response.getTransports().join(',')
                : undefined;

            await authApi.completeWebAuthnRegistration({
                challengeId: opts.challengeId,
                tokenName: newTokenName.trim(),
                credentialId: bufferToBase64Url(credential.rawId),
                clientDataJson: bufferToBase64Url(response.clientDataJSON),
                attestationObject: bufferToBase64Url(response.attestationObject),
                transports,
                twoFactorCode: twoFactorEnabled ? totpCode.trim() : undefined
            });

            setNewTokenName('');
            setTotpCode('');
            onNotify(t('profileSecurity.hardware.boundSuccess'));
            await loadKeys();
            onStatusChanged();
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('auth.passkey.failed'));
        } finally {
            setBusy(false);
        }
    };

    const handleDeleteKey = async (keyId: string) => {
        if (!window.confirm(t('profileSecurity.hardware.removeKeyConfirm'))) return;

        let code: string | undefined;
        if (twoFactorEnabled) {
            const promptVal = window.prompt(t('profileSecurity.hardware.totpPrompt'));
            if (!promptVal) return;
            code = promptVal.trim();
        }

        setDeletingId(keyId);
        try {
            await authApi.deleteWebAuthnKey(keyId, code);
            onNotify(t('profileSecurity.hardware.unboundSuccess'));
            await loadKeys();
            onStatusChanged();
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to remove security key.'));
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="bg-surface-raised border border-border-subtle rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl border ${
                        keys.length > 0
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-secondary/10 text-secondary border-secondary/20'
                    }`}>
                        <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-heading font-bold text-text-heading">
                                {t('profileSecurity.hardware.title')}
                            </h3>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                keys.length > 0
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                                    : 'bg-muted text-text-caption border border-border-subtle'
                            }`}>
                                {keys.length > 0
                                    ? t('profileSecurity.hardware.registeredKeysTitle', { count: keys.length })
                                    : t('profileSecurity.hardware.unboundStatus')}
                            </span>
                        </div>
                        <p className="text-xs text-text-caption mt-1">
                            {t('profileSecurity.hardware.subtitle')}
                        </p>
                    </div>
                </div>
            </div>

            {!isWebAuthnSupported && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{t('profileSecurity.hardware.unsupportedNotice')}</span>
                </div>
            )}

            {/* Existing Registered Keys */}
            {loadingKeys ? (
                <div className="py-4 flex justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-secondary" />
                </div>
            ) : keys.length > 0 && (
                <div className="space-y-2.5">
                    {keys.map((k) => (
                        <div
                            key={k.id}
                            className="p-4 rounded-xl bg-surface border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                            <div className="flex items-start gap-3 min-w-0">
                                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                    <div className="text-sm font-bold text-text-heading truncate">{k.name}</div>
                                    <div className="text-[11px] text-text-caption mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                                        <span>{t('profileSecurity.hardware.boundAtLabel', { date: formatLocalizedDateTime(k.createdAt) })}</span>
                                        <span>•</span>
                                        <span>
                                            {k.lastUsedAt
                                                ? t('profileSecurity.hardware.lastUsed', { date: formatLocalizedDateTime(k.lastUsedAt) })
                                                : t('profileSecurity.hardware.neverUsed')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                disabled={deletingId === k.id}
                                onClick={() => handleDeleteKey(k.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-colors cursor-pointer disabled:opacity-50 self-end sm:self-center shrink-0"
                            >
                                {deletingId === k.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>{t('profileSecurity.hardware.unbindBtn')}</span>
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add New Security Key Form */}
            <form onSubmit={handleRegister} className="space-y-4 pt-2 border-t border-border-subtle">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-heading">
                            {t('profileSecurity.hardware.tokenNameLabel')}
                        </label>
                        <input
                            type="text"
                            required
                            value={newTokenName}
                            onChange={(e) => setNewTokenName(e.target.value)}
                            placeholder={t('profileSecurity.hardware.tokenNamePlaceholder')}
                            className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle text-xs text-text-heading focus:outline-none focus:border-secondary"
                        />
                    </div>

                    {twoFactorEnabled && (
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-text-heading">
                                {t('profileSecurity.password.totpRequiredLabel')}
                            </label>
                            <input
                                type="text"
                                required
                                value={totpCode}
                                onChange={(e) => setTotpCode(e.target.value)}
                                placeholder="000000"
                                className="w-full h-10 px-3 rounded-xl bg-surface border border-border-subtle font-mono text-xs text-text-heading focus:outline-none focus:border-secondary"
                            />
                        </div>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={busy || !newTokenName.trim() || !isWebAuthnSupported}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50"
                >
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{busy ? t('profileSecurity.hardware.registering') : t('profileSecurity.hardware.registerBtn')}</span>
                </button>
            </form>
        </div>
    );
};
