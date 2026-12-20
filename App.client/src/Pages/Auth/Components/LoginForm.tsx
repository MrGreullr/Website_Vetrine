import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

interface LoginFormProps {
    onSubmit: (e: FormEvent, email: string, password: string) => Promise<void> | void;
    isLoading: boolean;
}

export default function LoginForm({ onSubmit, isLoading }: LoginFormProps) {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = (e: FormEvent) => {
        onSubmit(e, email, password);
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5 font-[family-name:var(--font-sans)]">
            <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                    {t('auth.login.emailLabel', 'Adresse Email')}
                </label>
                <input
                    id="email"
                    type="email"
                    placeholder={t('auth.common.emailPlaceholder', 'contact@exemple.com')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                />
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                        {t('auth.login.passwordLabel', 'Mot de passe')}
                    </label>
                    <a href="/forgot-password" className="text-[11px] font-semibold text-secondary hover:text-text-heading transition-colors tracking-wide">
                        {t('auth.login.forgotPassword', 'Mot de passe oublié ?')}
                    </a>
                </div>

                <div className="relative">
                    <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder={t('auth.common.passwordPlaceholder', '••••••••')}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={isLoading}
                        className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 pr-10 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                    />

                    <button
                        type="button"
                        onClick={togglePasswordVisibility}
                        aria-label={showPassword ? t('auth.login.hidePassword') : t('auth.login.showPassword')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-caption hover:text-secondary focus:outline-none transition-colors"
                    >
                        {showPassword ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                <line x1="2" x2="22" y1="2" y2="22" />
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm text-xs font-bold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-[#0F2822] text-[#faf5e6] hover:bg-secondary hover:text-white h-11 px-4 py-2 w-full uppercase tracking-widest shadow-sm mt-4"
            >
                {isLoading ? (
                    <span className="flex items-center gap-2">
                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-inherit" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {t('auth.login.loading', 'Connexion...')}
                    </span>
                ) : (
                    t('auth.login.button', 'Se Connecter')
                )}
            </button>
        </form>
    );
}