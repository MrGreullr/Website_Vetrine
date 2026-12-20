import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Building2, Scale, FileCheck, ArrowLeft } from 'lucide-react';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

export default function MentionsLegalesPage() {
    const { t } = useTranslation();
    const { companyInfo, seoInfo } = useSiteSettings();
    const orgName = companyInfo.name || 'Enterprise Platform';

    return (
        <div className="min-h-screen bg-background text-text-body font-sans pt-28 md:pt-36 pb-24">
            <SeoHelmet
                meta={seoConfig.legalNotice({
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
                        <Scale className="w-3.5 h-3.5" />
                        {t('legalPages.legalNotice.badge')}
                    </div>

                    <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-text-heading leading-tight">
                        {t('legalPages.legalNotice.title')}
                    </h1>
                    <p className="text-sm sm:text-base text-text-caption leading-relaxed">
                        {t('legalPages.legalNotice.subtitle', { org: orgName })}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="bg-surface-raised border border-border/50 rounded-2xl p-6 space-y-3 shadow-sm">
                        <h2 className="font-serif text-xl font-bold text-text-heading flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-primary" />
                            {t('legalPages.legalNotice.publisherTitle')}
                        </h2>
                        <dl className="space-y-2.5 text-sm">
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.orgNameLabel')}</dt>
                                <dd className="font-semibold text-text-heading">{orgName}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.legalFormLabel')}</dt>
                                <dd className="text-text-body">{companyInfo.legalForm}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.hqLabel')}</dt>
                                <dd className="text-text-body">{companyInfo.address}</dd>
                            </div>
                            {companyInfo.showroomAddress && (
                                <div>
                                    <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.officeLabel')}</dt>
                                    <dd className="text-text-body">{companyInfo.showroomAddress}</dd>
                                </div>
                            )}
                        </dl>
                    </section>

                    <section className="bg-surface-raised border border-border/50 rounded-2xl p-6 space-y-3 shadow-sm">
                        <h2 className="font-serif text-xl font-bold text-text-heading flex items-center gap-2">
                            <FileCheck className="w-5 h-5 text-primary" />
                            {t('legalPages.legalNotice.registrationTitle')}
                        </h2>
                        <dl className="space-y-2.5 text-sm">
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.rcLabel')}</dt>
                                <dd className="font-mono text-text-heading">{companyInfo.legalRC}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.nifLabel')}</dt>
                                <dd className="font-mono text-text-body">{companyInfo.legalNIF}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.nisLabel')}</dt>
                                <dd className="font-mono text-text-body">{companyInfo.legalNIS}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-text-caption uppercase tracking-wider">{t('legalPages.legalNotice.regulatorLabel')}</dt>
                                <dd className="text-text-body">{companyInfo.legalRegulator}</dd>
                            </div>
                        </dl>
                    </section>
                </div>

                <section className="bg-surface-raised border border-border/50 rounded-2xl p-6 md:p-8 space-y-4 shadow-sm">
                    <h2 className="font-serif text-xl font-bold text-text-heading flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-primary" />
                        {t('legalPages.legalNotice.ipTitle')}
                    </h2>
                    <div className="space-y-3 text-sm text-text-body leading-relaxed">
                        <p>
                            <strong>{t('legalPages.legalNotice.accuracyStrong')}</strong>{' '}
                            {t('legalPages.legalNotice.accuracyBody')}
                        </p>
                        <p>
                            <strong>{t('legalPages.legalNotice.ipStrong')}</strong>{' '}
                            {t('legalPages.legalNotice.ipBody', { org: orgName })}
                        </p>
                        <p>
                            <strong>{t('legalPages.legalNotice.contactStrong')}</strong>{' '}
                            {t('legalPages.legalNotice.contactBodyPrefix')}{' '}
                            <a href={`mailto:${companyInfo.email}`} className="text-primary hover:underline font-medium">
                                {companyInfo.email}
                            </a>{' '}
                            {t('legalPages.legalNotice.contactBodyOrPhone')}{' '}
                            <a href={companyInfo.phoneHref} className="text-primary hover:underline font-medium">
                                {companyInfo.phone}
                            </a>.
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
}
