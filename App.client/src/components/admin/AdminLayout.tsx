import React, { useState } from 'react';
import { Outlet, NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    LayoutDashboard,
    Inbox,
    Layers,
    Image as ImageIcon,
    Archive,
    ShieldCheck,
    History,
    Sliders,
    LogOut,
    ExternalLink,
    Menu,
    X,
    ChevronRight,
    UserCircle2
} from 'lucide-react';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import LanguageSwitcher from '@/components/LanguageToggle';
import { useTheme } from '@/features/theme/ThemeProvider';
import { useLanguageStore } from '@/stores/language.store';
import { useSiteSettings } from '@/features/settings/useSiteSettings';

interface NavItem {
    labelKey: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    requiredRole?: string;
}

const NAV_ITEMS: NavItem[] = [
    { labelKey: 'adminNav.dashboard', path: '/admin', icon: LayoutDashboard },
    { labelKey: 'adminNav.submissions', path: '/admin/submissions', icon: Inbox },
    { labelKey: 'adminNav.catalog', path: '/admin/catalog', icon: Layers },
    { labelKey: 'adminNav.media', path: '/admin/media', icon: ImageIcon },
    { labelKey: 'adminNav.archives', path: '/admin/archives', icon: Archive, requiredRole: 'Admin' },
    { labelKey: 'adminNav.access', path: '/admin/access', icon: ShieldCheck, requiredRole: 'Admin' },
    { labelKey: 'adminNav.audits', path: '/admin/audits', icon: History, requiredRole: 'Admin' },
    { labelKey: 'adminNav.settings', path: '/admin/settings', icon: Sliders, requiredRole: 'Admin' },
];

export const AdminLayout: React.FC = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();
    const { resolvedMode } = useTheme();
    const language = useLanguageStore((s) => s.language);
    const { companyInfo } = useSiteSettings();
    const [mobileOpen, setMobileOpen] = useState(false);
    const logoSrc = companyInfo.resolveLogoUrl(language, resolvedMode);

    const isPlatformAdmin = user?.roles?.includes('Admin') ?? false;

    // Filter items based on role
    const filteredNavItems = NAV_ITEMS.filter(item => {
        if (item.requiredRole === 'Admin' && !isPlatformAdmin) return false;
        return true;
    });

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    // Calculate current breadcrumb label
    const currentItem = NAV_ITEMS.find(item => {
        if (item.path === '/admin') return location.pathname === '/admin';
        return location.pathname.startsWith(item.path);
    });

    return (
        <div className="min-h-screen bg-background text-text-body flex antialiased">
            {/* Mobile Backdrop */}
            {mobileOpen && (
                <div
                    aria-hidden="true"
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
                />
            )}

            {/* Sidebar (Desktop & Mobile Drawer) */}
            <aside
                className={`fixed lg:sticky top-0 start-0 z-50 w-72 h-screen max-h-screen bg-surface-raised border-e border-border/40 flex-col transition-transform duration-300 ease-in-out select-none ${
                    mobileOpen ? 'flex translate-x-0' : 'hidden lg:flex'
                }`}
            >
                {/* Brand / Logo Header */}
                <div className="h-16 px-6 flex items-center justify-between border-b border-border/30 shrink-0">
                    <Link to="/admin" className="flex items-center gap-3 group min-w-0">
                        <img
                            src={logoSrc}
                            alt={companyInfo.name || 'Enterprise Platform'}
                            onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.fallbackApplied) {
                                    img.dataset.fallbackApplied = '1';
                                    img.src = resolvedMode === 'light' ? '/logo-light.svg' : '/logo.svg';
                                }
                            }}
                            className="h-9 w-auto max-w-[140px] object-contain group-hover:scale-105 transition-transform"
                        />
                        <span className="text-[10px] uppercase tracking-widest text-primary font-medium font-mono truncate">
                            {t('adminNav.adminLabel')}
                        </span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="p-1.5 rounded-lg text-text-caption hover:text-text-heading lg:hidden"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation Menu (Scrollable independently if viewport height is compact) */}
                <nav className="p-4 space-y-1.5 flex-1 overflow-y-auto min-h-0 overscroll-contain">
                    <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-text-caption/80 font-mono">
                        {t('adminNav.operationsHeader')}
                    </div>
                    {filteredNavItems.map(item => {
                        const Icon = item.icon;
                        const isActive = item.path === '/admin'
                            ? location.pathname === '/admin'
                            : location.pathname.startsWith(item.path);

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                                    isActive
                                        ? 'bg-primary text-primary-foreground font-semibold shadow-md shadow-primary/20'
                                        : 'text-text-caption hover:text-text-heading hover:bg-surface/60'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Icon className={`w-4 h-4 transition-colors ${
                                        isActive ? 'text-primary-foreground' : 'text-text-caption group-hover:text-primary'
                                    }`} />
                                    <span>{t(item.labelKey)}</span>
                                </div>
                                {item.badge && (
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        isActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-primary/15 text-primary'
                                    }`}>
                                        {item.badge}
                                    </span>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>

                {/* User Profile & Sign Out Footer (Always pinned in view at the bottom) */}
                <div className="p-4 border-t border-border/30 bg-surface/40 shrink-0">
                    <div className="flex items-center justify-between mb-3 px-1">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                                {user ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'OP' : <UserCircle2 className="w-4 h-4" />}
                            </div>
                            <div className="truncate">
                                <div className="text-xs font-bold text-text-heading truncate">
                                    {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email : t('adminNav.defaultUser')}
                                </div>
                                <div className="text-[10px] text-text-caption truncate font-mono">
                                    {user?.roles?.[0] || t('adminNav.defaultRole')}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            title={t('adminNav.logoutTooltip')}
                            className="p-1.5 rounded-lg text-text-caption hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>

                    <Link
                        to="/"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg border border-border/40 text-[11px] text-text-caption hover:text-primary hover:border-primary/40 transition-colors bg-surface/50 font-medium"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {t('adminNav.viewPublicSite')}
                    </Link>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Command Bar Header */}
                <header className="h-16 px-3 sm:px-6 bg-surface-raised/80 backdrop-blur-md border-b border-border/30 flex items-center justify-between gap-2 sticky top-0 z-30">
                    <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label={t('adminNav.openMenu')}
                            className="p-2 -ms-1 sm:ms-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-text-caption hover:text-text-heading lg:hidden cursor-pointer shrink-0"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-text-caption min-w-0">
                            <Link
                                to="/admin"
                                className={`${currentItem && currentItem.path !== '/admin' ? 'hidden sm:inline' : 'inline'} hover:text-primary transition-colors font-medium shrink-0`}
                            >
                                {t('adminNav.backoffice')}
                            </Link>
                            {currentItem && currentItem.path !== '/admin' && (
                                <>
                                    <ChevronRight className="hidden sm:block w-3.5 h-3.5 opacity-40 rtl:rotate-180 shrink-0" />
                                    <span className="text-text-heading font-semibold truncate">
                                        {t(currentItem.labelKey)}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                        <LanguageSwitcher />
                        <ThemeToggle variant="icon" />
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium bg-primary/10 text-primary border border-primary/20">
                            {t('adminNav.connectedStatus')}
                        </span>
                    </div>
                </header>

                {/* Sub-view Content Outlet */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1800px] w-full mx-auto min-w-0">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
