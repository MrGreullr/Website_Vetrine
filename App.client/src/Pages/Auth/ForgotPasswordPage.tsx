import React, { useState } from 'react';
import type { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/authentication/API/authAPI';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export default function ForgotPasswordPage() {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            await authApi.forgotPassword({ email });
            setIsSubmitted(true);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || t('auth.forgotPassword.errorDefault'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <SeoHelmet meta={seoConfig.forgotPassword()} />
            <div className="min-h-screen flex items-center justify-center pt-20 px-4">
                <div className="max-w-md w-full bg-card border border-border p-8 rounded-2xl shadow-lg">
                    <div className="text-center mb-8">
                        <h1 className="text-2xl font-heading font-bold mb-2 text-foreground">{t('auth.forgotPassword.title')}</h1>
                        <p className="text-sm text-muted-foreground">
                            {t('auth.forgotPassword.description')}
                        </p>
                    </div>

                    {isSubmitted ? (
                        <div className="text-center space-y-6">
                            <div className="p-4 bg-[#e0ddd5] text-primary rounded-lg border border-primary/20">
                                {t('auth.forgotPassword.successMessage', { email })}
                            </div>
                            <Button variant="outline" className="w-full" asChild>
                                <Link to="/login">{t('auth.forgotPassword.returnToLogin')}</Link>
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {error && (
                                <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md border border-destructive/20">
                                    {error}
                                </div>
                            )}
                            <div className="space-y-2">
                                <label htmlFor="email" className="text-sm font-medium text-foreground">{t('auth.common.email')}</label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder={t('auth.common.emailPlaceholder')}
                                    required
                                />
                            </div>
                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? t('auth.forgotPassword.sending') : t('auth.forgotPassword.submitButton')}
                            </Button>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
}