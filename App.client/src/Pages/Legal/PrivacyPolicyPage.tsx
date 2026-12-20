import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, Shield, Database, ArrowLeft } from 'lucide-react';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

export default function PrivacyPolicyPage() {
    const { t } = useTranslation();
    const { companyInfo, seoInfo } = useSiteSettings();
    const orgName = companyInfo.name || 'Enterprise Platform';

    return (
        <div className="min-h-screen bg-background text-text-body font-sans pt-28 md:pt-36 pb-24">
            <SeoHelmet
                meta={seoConfig.privacyPolicy({
                    brandName: orgName,
                    baseUrl: seoInfo.baseUrl,
                    googleVerification: seoInfo.googleVerification,
                })}
            />

            <div className="max-w-4xl mx-auto px-6 sm:px-8 space-y-10">
                <div className="flex flex-col items-start gap-4">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary hover:underline"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                        {t('legalPages.backHome')}
                    </Link>

                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-widest">
                        <Lock className="w-3.5 h-3.5" />
                        {t('legalPages.privacy.badge')}
                    </div>

                    <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-text-heading leading-tight">
                        {t('legalPages.privacy.title')}
                    </h1>
                    <p className="text-sm sm:text-base text-text-caption leading-relaxed">
                        {t('legalPages.privacy.subtitle', { org: orgName })}
                    </p>
                </div>

                <div className="space-y-6">
                    <section className="bg-surface-raised border border-border/50 rounded-2xl p-6 md:p-8 space-y-3 shadow-sm">
                        <h2 className="font-serif text-xl font-bold text-text-heading flex items-center gap-2">
                            <Database className="w-5 h-5 text-primary" />
                            {t('legalPages.privacy.collectionTitle')}
                        </h2>
                        <div className="space-y-2.5 text-sm text-text-body leading-relaxed">
                            <p>{t('legalPages.privacy.collectionBody')}</p>
                        </div>
                    </section>

                    <section className="bg-surface-raised border border-border/50 rounded-2xl p-6 md:p-8 space-y-3 shadow-sm">
                        <h2 className="font-serif text-xl font-bold text-text-heading flex items-center gap-2">
                            <Shield className="w-5 h-5 text-primary" />
                            {t('legalPages.privacy.purposeTitle')}
                        </h2>
                        <div className="space-y-2.5 text-sm text-text-body leading-relaxed">
                            <p>{t('legalPages.privacy.purposeBody')}</p>
                            <p>
                                <strong>{t('legalPages.privacy.securityTitle')}</strong>{' '}
                                {t('legalPages.privacy.securityBody')}
                            </p>
                            <p>
                                <strong>{t('legalPages.privacy.rightsTitle')}</strong>{' '}
                                {t('legalPages.privacy.rightsBody')}{' '}
                                <a href={`mailto:${companyInfo.email}`} className="text-primary hover:underline font-medium">
                                    {companyInfo.email}
                                </a>
                            </p>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
