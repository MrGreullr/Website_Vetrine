import { useState } from 'react';
import type { FormEvent } from 'react';
import { AxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/features/authentication/API/authAPI';
import type { RegisterRequest } from '@/types/AuthTypes';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

// Industry-standard path alias imports
import RegisterForm from './Components/RegisterForm';
import AuthBranding from './Components/AuthBranding';

export default function RegisterPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const handleRegisterSubmit = async (e: FormEvent, firstName: string, lastName: string, email: string, password: string, confirmPassword: string) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setErrorMessage(t('auth.register.passwordsDoNotMatch'));
            return;
        }

        setIsLoading(true);
        setErrorMessage(null);

        try {
            const data: RegisterRequest = { firstName, lastName, email, password };
            const response = await authApi.register(data);
            setSuccessMessage(t('auth.register.welcomeSuccess', { name: response.firstName }));
            // Automatically redirect to the dashboard upon successful registration via React Router
            navigate('/');
        } catch (error: unknown) {
            const axiosError = error as AxiosError<{ message: string }>;
            setErrorMessage(axiosError.response?.data?.message || t('auth.register.registrationFailed'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <SeoHelmet meta={seoConfig.register()} />
            <div className="min-h-screen flex items-stretch w-full overflow-hidden bg-background">
                {/* Branding Panel */}
                <AuthBranding />

                {/* Form Panel */}
                <div className="w-full md:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-12 pt-24">
                    <div className="w-full max-w-md space-y-8">

                        <div className="space-y-2 text-center md:text-left">
                            <h2 className="text-3xl font-heading font-bold tracking-tight text-foreground">
                                {t('auth.register.title')}
                            </h2>
                            <p className="text-sm text-muted-foreground font-medium">
                                {t('auth.register.alreadyHaveAccount')}{' '}
                                <Link to="/login" className="text-primary hover:text-primary/80 transition-colors font-bold">
                                    {t('auth.register.logInLink')}
                                </Link>
                            </p>
                        </div>

                        { }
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

                        {/* Register Form */}
                        <div className="transition-all duration-300">
                            <RegisterForm onSubmit={handleRegisterSubmit} isLoading={isLoading} />
                        </div>

                        { }
                        {/* Secure lock footer */}
                        <div className="text-center pt-2">
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-medium font-sans">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 text-primary">
                                    <path d="M20 13c0 5-3.5 7.5-7.66 9.7a1 1 0 0 1-.68 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 .76-.97l8-2a1 1 0 0 1 .48 0l8 2A1 1 0 0 1 20 13Z"></path>
                                    <path d="M12 22v-5"></path>
                                    <path d="M12 8v-1"></path>
                                    <path d="M4.5 10.5 8 13"></path>
                                    <path d="M19.5 10.5 16 13"></path>
                                </svg>
                                {t('auth.register.securityBadge')}
                            </span>
                        </div>

                    </div>
                </div>
            </div>
        </>
    );
}