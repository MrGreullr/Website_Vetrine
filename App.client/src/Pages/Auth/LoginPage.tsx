import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, KeyRound, ArrowLeft, Loader2, Fingerprint } from 'lucide-react';
import { authApi } from '@/features/authentication/API/authAPI';
import { base64UrlToBuffer, bufferToBase64Url } from '@/utils/webauthn';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

import LoginForm from './Components/LoginForm';
import AuthBranding from './Components/AuthBranding';

export default function LoginPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [passkeyBusy, setPasskeyBusy] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // 2FA challenge state
    const [twoFactorStep, setTwoFactorStep] = useState(false);
    const [pendingEmail, setPendingEmail] = useState('');
    const [twoFactorToken, setTwoFactorToken] = useState('');
    const [twoFactorCode, setTwoFactorCode] = useState('');
    const [useRecoveryCode, setUseRecoveryCode] = useState(false);

    const isWebAuthnSupported =
        typeof window !== 'undefined' &&
        typeof window.PublicKeyCredential !== 'undefined' &&
        typeof navigator.credentials?.get === 'function';

    const handleLoginSubmit = async (e: FormEvent, email: string, password: string) => {
        e.preventDefault();
        if (!email || !password) {
            setErrorMessage(t('auth.login.fillAllFields'));
            return;
        }

        setIsLoading(true);
        setErrorMessage(null);

        try {
            const response = await authApi.login({ email, password });

            if (response.requiresTwoFactor && response.twoFactorToken) {
                setPendingEmail(response.email || email);
                setTwoFactorToken(response.twoFactorToken);
                setTwoFactorStep(true);
                setTwoFactorCode('');
                setUseRecoveryCode(false);
                return;
            }

            if (response.requiresTwoFactorSetup) {
                setSuccessMessage(t('auth.twoFactor.setupRequiredNotice'));
                navigate('/profile');
                return;
            }

            setSuccessMessage(t('auth.login.welcomeSuccess', { name: response.firstName }));
            navigate('/');
        } catch (error: unknown) {
            const err = error as Error;
            setErrorMessage(err.message || t('auth.login.invalidCredentials'));
        } finally {
            setIsLoading(false);
        }
    };

    const handlePasskeyLogin = async () => {
        if (!isWebAuthnSupported) {
            setErrorMessage(t('auth.passkey.unsupported'));
            return;
        }

        setPasskeyBusy(true);
        setErrorMessage(null);
        try {
            const opts = await authApi.getWebAuthnLoginOptions();
            const assertion = (await navigator.credentials.get({
                publicKey: {
                    challenge: base64UrlToBuffer(opts.challenge),
                    rpId: opts.rpId,
                    userVerification: 'preferred',
                    timeout: 60000
                }
            })) as PublicKeyCredential | null;

            if (!assertion) throw new Error(t('auth.passkey.failed'));

            const resp = assertion.response as AuthenticatorAssertionResponse;
            const authRes = await authApi.completePasskeyLogin({
                challengeId: opts.challengeId,
                credentialId: bufferToBase64Url(assertion.rawId),
                clientDataJson: bufferToBase64Url(resp.clientDataJSON),
                authenticatorData: bufferToBase64Url(resp.authenticatorData),
                signature: bufferToBase64Url(resp.signature)
            });

            setSuccessMessage(t('auth.login.welcomeSuccess', { name: authRes.firstName }));
            navigate('/');
        } catch (err: unknown) {
            setErrorMessage(err instanceof Error ? err.message : t('auth.passkey.failed'));
        } finally {
            setPasskeyBusy(false);
        }
    };

    const handleTwoFactorSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!twoFactorCode.trim()) {
            setErrorMessage(t('auth.twoFactor.invalidCode'));
            return;
        }

        setIsLoading(true);
        setErrorMessage(null);

        try {
            const response = await authApi.loginTwoFactor({
                email: pendingEmail,
                twoFactorToken,
                twoFactorCode: twoFactorCode.trim(),
                isRecoveryCode: useRecoveryCode
            });

            setSuccessMessage(t('auth.login.welcomeSuccess', { name: response.firstName }));
            navigate('/');
        } catch (error: unknown) {
            const err = error as Error;
            setErrorMessage(err.message || t('auth.twoFactor.invalidCode'));
        } finally {
            setIsLoading(false);
        }
    };

    const handleTwoFactorHardwareKey = async () => {
        if (!isWebAuthnSupported) {
            setErrorMessage(t('auth.passkey.unsupported'));
            return;
        }

        setPasskeyBusy(true);
        setErrorMessage(null);
        try {
            const opts = await authApi.getWebAuthnLoginOptions(pendingEmail);
            const assertion = (await navigator.credentials.get({
                publicKey: {
                    challenge: base64UrlToBuffer(opts.challenge),
                    rpId: opts.rpId,
                    allowCredentials: opts.allowCredentialIds.map((id) => ({
                        id: base64UrlToBuffer(id),
                        type: 'public-key' as const
                    })),
                    userVerification: 'preferred',
                    timeout: 60000
                }
            })) as PublicKeyCredential | null;

            if (!assertion) throw new Error(t('auth.passkey.failed'));

            const resp = assertion.response as AuthenticatorAssertionResponse;
            const authRes = await authApi.completeTwoFactorWithHardwareKey({
                challengeId: opts.challengeId,
                credentialId: bufferToBase64Url(assertion.rawId),
                clientDataJson: bufferToBase64Url(resp.clientDataJSON),
                authenticatorData: bufferToBase64Url(resp.authenticatorData),
                signature: bufferToBase64Url(resp.signature),
                twoFactorToken
            });

            setSuccessMessage(t('auth.login.welcomeSuccess', { name: authRes.firstName }));
            navigate('/');
        } catch (err: unknown) {
            setErrorMessage(err instanceof Error ? err.message : t('auth.passkey.failed'));
        } finally {
            setPasskeyBusy(false);
        }
    };

    return (
        <>
            <SeoHelmet meta={seoConfig.login()} />
            <div className="min-h-screen w-full flex bg-background font-sans">
                <AuthBranding />

                <div className="w-full md:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-24 relative">
                    <div className="w-full max-w-md space-y-8">
                        {!twoFactorStep ? (
                            <div className="space-y-2 text-center md:text-start">
                                <h2 className="text-3xl font-heading font-bold tracking-tight text-foreground">
                                    {t('auth.login.welcomeBackTitle')}
                                </h2>
                                <p className="text-sm text-muted-foreground font-medium">
                                    {t('auth.login.dontHaveAccount')}{' '}
                                    <Link to="/register" className="text-primary hover:text-primary/80 transition-colors font-bold">
                                        {t('auth.login.signUpLink')}
                                    </Link>
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2 text-center md:text-start">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/15 text-secondary border border-secondary/30 text-xs font-bold uppercase tracking-wider mb-1">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>2FA</span>
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-heading font-bold tracking-tight text-foreground">
                                    {t('auth.twoFactor.title')}
                                </h2>
                                <p className="text-sm text-muted-foreground font-medium">
                                    {t('auth.twoFactor.subtitle')}
                                </p>
                            </div>
                        )}

                        {errorMessage && (
                            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-destructive text-sm font-medium flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        {successMessage && (
                            <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-md text-green-600 dark:text-green-400 text-sm font-medium flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                    <polyline points="22 4 12 14.01 9 11.01" />
                                </svg>
                                <span>{successMessage}</span>
                            </div>
                        )}

                        {!twoFactorStep ? (
                            <div className="space-y-5 transition-all duration-300">
                                <LoginForm onSubmit={handleLoginSubmit} isLoading={isLoading || passkeyBusy} />

                                <div className="relative flex items-center justify-center">
                                    <div className="border-t border-border w-full" />
                                    <span className="bg-background px-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground absolute">
                                        {t('auth.passkey.orDivider')}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    disabled={isLoading || passkeyBusy || !isWebAuthnSupported}
                                    onClick={handlePasskeyLogin}
                                    className="inline-flex items-center justify-center gap-2 rounded-sm text-xs font-bold border border-border bg-surface-raised hover:bg-state-hover text-text-heading h-11 px-4 w-full uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
                                >
                                    {passkeyBusy ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-secondary" />
                                    ) : (
                                        <Fingerprint className="w-4 h-4 text-secondary" />
                                    )}
                                    <span>{passkeyBusy ? t('auth.passkey.authenticating') : t('auth.passkey.signInBtn')}</span>
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleTwoFactorSubmit} className="space-y-5 animate-fade-in">
                                <div className="space-y-2">
                                    <label htmlFor="twoFactorCode" className="text-xs font-bold uppercase tracking-wider text-text-heading flex items-center gap-2">
                                        <KeyRound className="w-3.5 h-3.5 text-secondary" />
                                        {useRecoveryCode ? t('auth.twoFactor.recoveryLabel') : t('auth.twoFactor.codeLabel')}
                                    </label>
                                    <input
                                        id="twoFactorCode"
                                        type="text"
                                        autoFocus
                                        autoComplete="one-time-code"
                                        placeholder={useRecoveryCode ? t('auth.twoFactor.recoveryPlaceholder') : t('auth.twoFactor.codePlaceholder')}
                                        value={twoFactorCode}
                                        onChange={(e) => setTwoFactorCode(e.target.value)}
                                        disabled={isLoading || passkeyBusy}
                                        className="flex h-12 w-full rounded-sm border border-border bg-background px-3 py-2 text-center font-mono text-lg tracking-widest text-text-heading focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:opacity-50"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={isLoading || passkeyBusy}
                                    className="inline-flex items-center justify-center rounded-sm text-xs font-bold bg-[#0F2822] text-[#faf5e6] hover:bg-secondary hover:text-white h-11 px-4 py-2 w-full uppercase tracking-widest shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                                >
                                    {isLoading ? (
                                        <span className="flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            {t('auth.twoFactor.verifying')}
                                        </span>
                                    ) : (
                                        t('auth.twoFactor.verifyBtn')
                                    )}
                                </button>

                                {isWebAuthnSupported && (
                                    <button
                                        type="button"
                                        disabled={isLoading || passkeyBusy}
                                        onClick={handleTwoFactorHardwareKey}
                                        className="inline-flex items-center justify-center gap-2 rounded-sm text-xs font-bold border border-border bg-surface-raised hover:bg-state-hover text-text-heading h-10 px-4 w-full transition-all cursor-pointer disabled:opacity-50"
                                    >
                                        {passkeyBusy ? (
                                            <Loader2 className="w-4 h-4 animate-spin text-secondary" />
                                        ) : (
                                            <Fingerprint className="w-4 h-4 text-secondary" />
                                        )}
                                        <span>{passkeyBusy ? t('auth.passkey.authenticating') : t('auth.passkey.twoFactorHardwareBtn')}</span>
                                    </button>
                                )}

                                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setUseRecoveryCode((prev) => !prev);
                                            setTwoFactorCode('');
                                            setErrorMessage(null);
                                        }}
                                        className="text-secondary hover:underline font-semibold cursor-pointer"
                                    >
                                        {useRecoveryCode ? t('auth.twoFactor.useTotpBtn') : t('auth.twoFactor.useRecoveryBtn')}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTwoFactorStep(false);
                                            setTwoFactorToken('');
                                            setTwoFactorCode('');
                                            setErrorMessage(null);
                                        }}
                                        className="inline-flex items-center gap-1 text-text-caption hover:text-text-heading cursor-pointer"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                                        <span>{t('auth.twoFactor.backToLogin')}</span>
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="text-center pt-2">
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-medium font-sans">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 text-primary">
                                    <path d="M20 13c0 5-3.5 7.5-7.66 9.7a1 1 0 0 1-.68 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 .76-.97l8-2a1 1 0 0 1 .48 0l8 2A1 1 0 0 1 20 13Z"></path>
                                    <path d="M12 22v-5"></path>
                                    <path d="M12 8v-1"></path>
                                    <path d="M4.5 10.5 8 13"></path>
                                    <path d="M19.5 10.5 16 13"></path>
                                </svg>
                                {t('auth.login.securityBadge')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
