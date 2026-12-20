import React, { useState } from 'react';
import type { AxiosError } from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/authentication/API/authAPI';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export default function ResetPasswordPage() {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const email = searchParams.get('email') || '';
    const token = searchParams.get('token') || '';

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (newPassword !== confirmPassword) {
            setError(t('auth.resetPassword.passwordsDoNotMatch'));
            return;
        }

        setIsLoading(true);
        try {
            await authApi.resetPassword({ email, token, newPassword });
            setIsSuccess(true);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || t('auth.resetPassword.errorDefault'));
        } finally {
            setIsLoading(false);
        }
    };

    if (!email || !token) {
        return (
            <>
                <SeoHelmet meta={seoConfig.resetPassword()} />
                <div className="min-h-screen flex items-center justify-center pt-20">
                    <p className="text-destructive">{t('auth.resetPassword.invalidLink')}</p>
                </div>
            </>
        );
    }

    return (
        <>
            <SeoHelmet meta={seoConfig.resetPassword()} />
            <div className="min-h-screen flex items-center justify-center pt-20 px-4">
                <div className="max-w-md w-full bg-card border border-border p-8 rounded-2xl shadow-lg">
                    <div className="text-center mb-8">
                        <h1 className="text-2xl font-heading font-bold mb-2 text-foreground">{t('auth.resetPassword.title')}</h1>
                        <p className="text-sm text-muted-foreground">{t('auth.resetPassword.description')}</p>
                    </div>

                    {isSuccess ? (
                        <div className="text-center space-y-6">
                            <div className="p-4 bg-[#e0ddd5] text-primary rounded-lg border border-primary/20">
                                {t('auth.resetPassword.successMessage')}
                            </div>
                            <Button className="w-full" asChild>
                                <Link to="/login">{t('auth.resetPassword.goToLogin')}</Link>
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
                                <label className="text-sm font-medium text-foreground">{t('auth.resetPassword.newPasswordLabel')}</label>
                                <Input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">{t('auth.resetPassword.confirmPasswordLabel')}</label>
                                <Input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? t('auth.resetPassword.resetting') : t('auth.resetPassword.submitButton')}
                            </Button>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
}