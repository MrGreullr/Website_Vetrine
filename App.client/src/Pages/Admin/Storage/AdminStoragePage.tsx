import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    HardDrive,
    ArrowUpRight,
    Image as ImageIcon
} from 'lucide-react';
import PermissionGuard from '@/components/guards/PermissionGuard';
import { MediaProviderForm } from '@/Pages/Settings/Components/MediaProviderForm';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export const AdminStoragePage: React.FC = () => {
    const { t } = useTranslation();

    return (
        <PermissionGuard
            requiredPermissions={[
                'Permissions.Settings.View',
                'Permissions.Settings.Edit'
            ]}
            fallback={
                <div className="p-12 text-center text-destructive font-medium bg-card border border-border-subtle rounded-2xl max-w-xl mx-auto my-12 shadow-sm">
                    {t('adminSettings.accessDenied', 'Access restricted: insufficient permissions to configure cloud storage.')}
                </div>
            }
        >
            <SeoHelmet meta={seoConfig.settings()} />
            <div className="space-y-6 animate-fade-in">
                {/* Header Section matching backoffice design language */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-border/40">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="p-1.5 rounded-lg bg-secondary/15 text-secondary border border-secondary/30">
                                <HardDrive className="w-4 h-4" />
                            </span>
                            <span className="text-[11px] font-bold uppercase tracking-widest text-text-caption font-mono">
                                {t('adminSettings.storageForm.eyebrow', 'Infrastructure & Storage')}
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-heading tracking-tight">
                            {t('adminSettings.tabs.media.title', 'Cloud Storage & S3')}
                        </h1>
                        <p className="text-xs sm:text-sm text-text-caption mt-1 max-w-2xl">
                            {t('adminSettings.tabs.media.desc', 'Select your media persistence provider and test credentials in real time.')}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            to="/admin/media"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-border-subtle bg-surface-card hover:bg-surface-hover text-text-heading transition-all shadow-2xs hover:border-secondary/40"
                        >
                            <ImageIcon className="w-3.5 h-3.5 text-secondary" />
                            {t('adminPages.media.title')}
                            <ArrowUpRight className="w-3 h-3 text-text-caption" />
                        </Link>
                    </div>
                </div>

                {/* Storage Provider Configuration Form */}
                <div className="animate-fade-in">
                    <MediaProviderForm />
                </div>
            </div>
        </PermissionGuard>
    );
};

export default AdminStoragePage;
