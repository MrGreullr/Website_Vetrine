import React from 'react';
import { Globe, ExternalLink } from 'lucide-react';
import PermissionGuard from '@/components/guards/PermissionGuard';
import { SiteContentControlPanel } from '@/Pages/Settings/Components/SiteContentControlPanel';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export const AdminVitrinePage: React.FC = () => {
    return (
        <PermissionGuard
            requiredPermissions={[
                'Permissions.Settings.View',
                'Permissions.Settings.Edit'
            ]}
            fallback={
                <div className="p-12 text-center text-destructive font-medium bg-card border border-border-subtle rounded-2xl max-w-xl mx-auto my-12 shadow-sm">
                    Accès restreint : vous ne disposez pas des autorisations nécessaires pour modifier le contenu de la vitrine.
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
                                <Globe className="w-4 h-4" />
                            </span>
                            <span className="text-[11px] font-bold uppercase tracking-widest text-text-caption font-mono">
                                Gestion Éditoriale & Vitrine
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-heading tracking-tight">
                            Vitrine & Contenu Public
                        </h1>
                        <p className="text-xs sm:text-sm text-text-caption mt-1 max-w-2xl">
                            Pilotez en direct les textes, coordonnées du showroom, diaporamas d'accueil, philosophie architecturale et publications d'actualités.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <a
                            href="/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-border-subtle bg-surface-card hover:bg-surface-hover text-text-heading transition-all shadow-2xs hover:border-secondary/40"
                        >
                            <ExternalLink className="w-3.5 h-3.5 text-secondary" />
                            Voir la vitrine en direct
                        </a>
                    </div>
                </div>

                {/* Sub-navigation & Control Panel */}
                <div className="animate-fade-in">
                    <SiteContentControlPanel />
                </div>
            </div>
        </PermissionGuard>
    );
};

export default AdminVitrinePage;
