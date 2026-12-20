import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

interface RegisterFormProps {
    onSubmit: (e: FormEvent, firstName: string, lastName: string, email: string, password: string, confirmPassword: string) => Promise<void> | void;
    isLoading: boolean;
}

export default function RegisterForm({ onSubmit, isLoading }: RegisterFormProps) {
    const { t } = useTranslation();
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleSubmit = (e: FormEvent) => {
        onSubmit(e, firstName, lastName, email, password, confirmPassword);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 font-[family-name:var(--font-sans)]">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label htmlFor="firstName" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                        {t('auth.register.firstName', 'Prénom')}
                    </label>
                    <input
                        id="firstName"
                        type="text"
                        placeholder={t('auth.register.firstNamePlaceholder', 'Jean')}
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                        disabled={isLoading}
                        className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                    />
                </div>
                <div className="space-y-2">
                    <label htmlFor="lastName" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                        {t('auth.register.lastName', 'Nom')}
                    </label>
                    <input
                        id="lastName"
                        type="text"
                        placeholder={t('auth.register.lastNamePlaceholder', 'Dupont')}
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                        disabled={isLoading}
                        className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                    {t('auth.register.emailLabel', 'Adresse Email')}
                </label>
                <input
                    id="email"
                    type="email"
                    placeholder={t('auth.register.emailPlaceholder', 'contact@exemple.com')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                />
            </div>

            <div className="space-y-2">
                <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                    {t('auth.register.passwordLabel', 'Mot de passe')}
                </label>
                <input
                    id="password"
                    type="password"
                    placeholder={t('auth.register.passwordPlaceholder', '••••••••')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                />
            </div>

            <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-text-heading">
                    {t('auth.register.confirmPassword', 'Confirmer le mot de passe')}
                </label>
                <input
                    id="confirmPassword"
                    type="password"
                    placeholder={t('auth.register.confirmPasswordPlaceholder', '••••••••')}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="flex h-11 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-text-body ring-offset-background placeholder:text-text-caption focus-visible:outline-none focus-visible:border-secondary focus-visible:ring-1 focus-visible:ring-secondary disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                />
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
                        {t('auth.register.loading', 'Création...')}
                    </span>
                ) : (
                    t('auth.register.button', 'Créer un compte')
                )}
            </button>
        </form>
    );
}