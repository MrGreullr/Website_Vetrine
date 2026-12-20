import React from 'react';
import { Archive } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import PermissionGuard from '@/components/guards/PermissionGuard';
import { GlobalArchivePanel } from '@/Pages/Settings/Components/GlobalArchivePanel';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export const AdminArchivesPage: React.FC = () => {
    const { t } = useTranslation();

    return (
        <PermissionGuard
            requiredPermissions={['Permissions.Settings.View', 'Permissions.Audits.View']}
            fallback={
                <div className="p-12 text-center text-destructive font-medium bg-card border border-border-subtle rounded-2xl max-w-xl mx-auto my-12 shadow-sm">
                    {t('adminPages.archives.accessDenied')}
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
                                <Archive className="w-4 h-4" />
                            </span>
                            <span className="text-[11px] font-bold uppercase tracking-widest text-text-caption font-mono">
                                {t('adminPages.archives.eyebrow')}
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-heading tracking-tight">
                            {t('adminPages.archives.title')}
                        </h1>
                        <p className="text-xs sm:text-sm text-text-caption mt-1 max-w-2xl">
                            {t('adminPages.archives.subtitle')}
                        </p>
                    </div>
                </div>

                {/* Global Archive Panel */}
                <div className="animate-fade-in">
                    <GlobalArchivePanel />
                </div>
            </div>
        </PermissionGuard>
    );
};

export default AdminArchivesPage;
