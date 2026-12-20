import { useSearchParams, Link } from 'react-router-dom';
import { 
    Settings, 
    HardDrive, 
    Globe, 
    Archive, 
    ArrowUpRight, 
    Users, 
    ClipboardList, 
    Image as ImageIcon 
} from 'lucide-react';
import PermissionGuard from '@/components/guards/PermissionGuard';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import { MediaProviderForm } from '@/Pages/Settings/Components/MediaProviderForm';
import { SiteContentControlPanel } from '@/Pages/Settings/Components/SiteContentControlPanel';
import { GlobalArchivePanel } from '@/Pages/Settings/Components/GlobalArchivePanel';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

type SettingsTab = 'content' | 'provider' | 'archives' | 'users' | 'audits' | 'library';

export default function SettingsPage() {
    const user = useAuthStore((state) => state.user);
    const isSuperAdmin = user?.roles?.includes('Admin') ?? false;

    const canViewSettings = isSuperAdmin || (user?.permissions?.includes('Permissions.Settings.View') ?? false) || (user?.permissions?.includes('Permissions.Settings.Edit') ?? false);
    const canViewArchive = isSuperAdmin;

    const [searchParams, setSearchParams] = useSearchParams();
    const tabParam = searchParams.get('tab') as SettingsTab | null;

    const activeTab: SettingsTab = (() => {
        if (tabParam && ['content', 'provider', 'archives', 'users', 'audits', 'library'].includes(tabParam)) {
            if (tabParam === 'archives' && canViewArchive) return 'archives';
            if (['content', 'provider'].includes(tabParam) && canViewSettings) return tabParam;
            if (['users', 'audits', 'library'].includes(tabParam)) return tabParam;
        }
        if (canViewSettings) return 'content';
        if (canViewArchive) return 'archives';
        return 'content';
    })();

    const handleTabChange = (tab: SettingsTab) => {
        setSearchParams({ tab });
    };

    return (
        <PermissionGuard
            requiredPermissions={[
                'Permissions.Settings.View',
                'Permissions.Settings.Edit'
            ]}
            fallback={
                <div className="p-12 text-center text-destructive font-medium bg-card border border-border-subtle rounded-2xl max-w-xl mx-auto my-12 shadow-sm">
                    Vous ne disposez pas des autorisations nécessaires pour accéder aux paramètres du système.
                </div>
            }
        >
            <SeoHelmet meta={seoConfig.settings()} />
            <div className="min-h-screen pt-4 pb-20 px-4 sm:px-6 lg:px-10 max-w-[1600px] mx-auto space-y-8 animate-fade-in">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-border-subtle">
                    <div>
                        <div className="flex items-center gap-2.5 mb-1.5">
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <Settings className="w-5 h-5" />
                            </div>
                            <span className="text-[11px] font-bold uppercase tracking-widest text-text-caption">
                                Administration Système
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-heading tracking-tight">
                            Paramètres & Vitrine
                        </h1>
                        <p className="text-xs sm:text-sm text-text-caption mt-1 max-w-2xl">
                            Personnalisez le contenu éditorial de la vitrine publique, configurez les fournisseurs de stockage cloud et consultez les archives globales.
                        </p>
                    </div>

                    {/* Dedicated Backoffice Quick Jump Chips */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            to="/admin/media"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-hover text-text-heading transition-all shadow-2xs"
                        >
                            <ImageIcon className="w-3.5 h-3.5 text-secondary" />
                            Médiathèque Cloud
                            <ArrowUpRight className="w-3 h-3 text-text-caption" />
                        </Link>
                        <Link
                            to="/admin/users"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-hover text-text-heading transition-all shadow-2xs"
                        >
                            <Users className="w-3.5 h-3.5 text-secondary" />
                            Équipe & Permissions
                            <ArrowUpRight className="w-3 h-3 text-text-caption" />
                        </Link>
                        <Link
                            to="/admin/audits"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border-subtle bg-surface-card hover:bg-surface-hover text-text-heading transition-all shadow-2xs"
                        >
                            <ClipboardList className="w-3.5 h-3.5 text-secondary" />
                            Journaux d'Audit
                            <ArrowUpRight className="w-3 h-3 text-text-caption" />
                        </Link>
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Navigation Sidebar Tabs */}
                    <aside className="w-full lg:w-64 shrink-0">
                        <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0" aria-label="Onglets de configuration">
                            {canViewSettings && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => handleTabChange('content')}
                                        className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl whitespace-nowrap transition-all ${
                                            activeTab === 'content'
                                                ? 'bg-primary text-primary-foreground shadow-sm'
                                                : 'text-text-body hover:bg-state-hover border border-transparent hover:border-border-subtle'
                                        }`}
                                    >
                                        <Globe className="w-4 h-4 mr-3 shrink-0" />
                                        Contenu & Vitrine
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleTabChange('provider')}
                                        className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl whitespace-nowrap transition-all ${
                                            activeTab === 'provider'
                                                ? 'bg-primary text-primary-foreground shadow-sm'
                                                : 'text-text-body hover:bg-state-hover border border-transparent hover:border-border-subtle'
                                        }`}
                                    >
                                        <HardDrive className="w-4 h-4 mr-3 shrink-0" />
                                        Stockage Cloud & S3
                                    </button>
                                </>
                            )}

                            {canViewArchive && (
                                <button
                                    type="button"
                                    onClick={() => handleTabChange('archives')}
                                    className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl whitespace-nowrap transition-all ${
                                        activeTab === 'archives'
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-text-body hover:bg-state-hover border border-transparent hover:border-border-subtle'
                                    }`}
                                >
                                    <Archive className="w-4 h-4 mr-3 shrink-0 text-secondary" />
                                    Archives Générales
                                </button>
                            )}
                        </nav>
                    </aside>

                    {/* Main Settings Display Area */}
                    <main className="flex-1 min-w-0">
                        {activeTab === 'content' && canViewSettings && (
                            <div className="animate-fade-in">
                                <SiteContentControlPanel />
                            </div>
                        )}

                        {activeTab === 'provider' && canViewSettings && (
                            <div className="space-y-6 animate-fade-in">
                                <MediaProviderForm />
                            </div>
                        )}

                        {activeTab === 'archives' && canViewArchive && (
                            <div className="animate-fade-in">
                                <GlobalArchivePanel />
                            </div>
                        )}

                        {/* Legacy Tab Relocation Cards */}
                        {activeTab === 'users' && (
                            <div className="p-8 bg-card border border-border-subtle rounded-2xl shadow-sm text-center space-y-4 animate-fade-in">
                                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                                    <Users className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-heading font-bold text-text-heading">
                                    Gestion des Utilisateurs & Rôles
                                </h3>
                                <p className="text-sm text-text-caption max-w-md mx-auto">
                                    Cette section a été migrée vers un centre de contrôle dédié dans le nouveau backoffice avec annuaire et matrice de permissions.
                                </p>
                                <Link
                                    to="/admin/users"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover shadow-sm transition-all"
                                >
                                    Accéder à l'espace Utilisateurs
                                    <ArrowUpRight className="w-4 h-4" />
                                </Link>
                            </div>
                        )}

                        {activeTab === 'audits' && (
                            <div className="p-8 bg-card border border-border-subtle rounded-2xl shadow-sm text-center space-y-4 animate-fade-in">
                                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                                    <ClipboardList className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-heading font-bold text-text-heading">
                                    Journaux d'Audit & Sécurité
                                </h3>
                                <p className="text-sm text-text-caption max-w-md mx-auto">
                                    Les journaux d'audit disposent désormais de leur propre interface avec filtres d'entités, badges d'action et inspecteur de différences JSON.
                                </p>
                                <Link
                                    to="/admin/audits"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover shadow-sm transition-all"
                                >
                                    Consulter les Journaux d'Audit
                                    <ArrowUpRight className="w-4 h-4" />
                                </Link>
                            </div>
                        )}

                        {activeTab === 'library' && (
                            <div className="p-8 bg-card border border-border-subtle rounded-2xl shadow-sm text-center space-y-4 animate-fade-in">
                                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                                    <ImageIcon className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-heading font-bold text-text-heading">
                                    Médiathèque & Pipeline d'Upload
                                </h3>
                                <p className="text-sm text-text-caption max-w-md mx-auto">
                                    La médiathèque est désormais intégrée au hub backoffice avec télémétrie disque en direct et contrôle des dimensions d'images.
                                </p>
                                <Link
                                    to="/admin/media"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover shadow-sm transition-all"
                                >
                                    Ouvrir la Médiathèque Backoffice
                                    <ArrowUpRight className="w-4 h-4" />
                                </Link>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </PermissionGuard>
    );
}
