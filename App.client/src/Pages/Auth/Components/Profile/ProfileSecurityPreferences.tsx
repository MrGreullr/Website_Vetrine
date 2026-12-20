import React from 'react';
import {
    KeyRound,
    CheckCircle2,
    AlertCircle,
    Loader2,
} from 'lucide-react';
import { useLanguageStore } from '@/stores/language.store';

type SupportedLanguage = 'fr' | 'en' | 'ar';

interface ProfileSecurityPreferencesProps {
    isSendingReset: boolean;
    resetSuccessMessage: string | null;
    resetErrorMessage: string | null;
    onRequestPasswordReset: () => void;
}

export const ProfileSecurityPreferences: React.FC<ProfileSecurityPreferencesProps> = ({
    isSendingReset,
    resetSuccessMessage,
    resetErrorMessage,
    onRequestPasswordReset,
}) => {
    const { language, setLanguage } = useLanguageStore();

    return (
        <div className="p-6 sm:p-7 rounded-3xl bg-surface-raised border border-border-subtle shadow-xs space-y-6">
            <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-secondary/15 text-secondary">
                    <KeyRound className="w-4 h-4" />
                </div>
                <div>
                    <h3 className="text-base font-bold text-text-heading">
                        Sécurité & Préférences d'Affichage
                    </h3>
                    <p className="text-xs text-text-caption">
                        Gérez vos accès et l'environnement linguistique de la plateforme.
                    </p>
                </div>
            </div>

            {/* Password Reset Feedback Banners */}
            {resetSuccessMessage && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5 text-xs animate-slide-up">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                    <span>{resetSuccessMessage}</span>
                </div>
            )}

            {resetErrorMessage && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive flex items-start gap-2.5 text-xs animate-slide-up">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{resetErrorMessage}</span>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Password Reset Service */}
                <div className="p-4 rounded-2xl bg-surface border border-border-subtle space-y-3">
                    <div>
                        <div className="text-xs font-bold text-text-heading">
                            Mot de passe du compte
                        </div>
                        <p className="text-[11px] text-text-caption mt-0.5">
                            Recevez un lien de modification sécurisé par email pour réinitialiser vos identifiants.
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={isSendingReset}
                        onClick={onRequestPasswordReset}
                        className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-surface-raised hover:bg-state-hover border border-border-subtle text-text-heading flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                    >
                        {isSendingReset ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-secondary" />
                        ) : (
                            <KeyRound className="w-3.5 h-3.5 text-secondary" />
                        )}
                        <span>Changer mon mot de passe</span>
                    </button>
                </div>

                {/* Language Selector Service */}
                <div className="p-4 rounded-2xl bg-surface border border-border-subtle space-y-3">
                    <div>
                        <div className="text-xs font-bold text-text-heading">
                            Langue de l'interface
                        </div>
                        <p className="text-[11px] text-text-caption mt-0.5">
                            Basculez instantanément l'affichage du portail.
                        </p>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                        {(['fr', 'en', 'ar'] as SupportedLanguage[]).map((lng) => {
                            const labels: Record<SupportedLanguage, string> = {
                                fr: 'Français',
                                en: 'English',
                                ar: 'العربية',
                            };
                            const isActive = language === lng;
                            return (
                                <button
                                    key={lng}
                                    type="button"
                                    onClick={() => setLanguage(lng)}
                                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isActive
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'bg-surface-raised text-text-body hover:bg-state-hover border border-border-subtle'
                                    }`}
                                >
                                    {labels[lng]}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};
