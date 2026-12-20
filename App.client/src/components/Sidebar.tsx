import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { User } from "@/types/AuthTypes";
import PermissionGuard from "@/components/guards/PermissionGuard";

interface SidebarProps {
    isOpen: boolean;
    closeSidebar: () => void;
    user: User | null;
    hasAccess: boolean;
}

export default function Sidebar({ isOpen, closeSidebar, user, hasAccess }: SidebarProps) {
    const { t } = useTranslation();
    const location = useLocation();
    const isActiveRoute = (path: string) => location.pathname === path;

    if (!hasAccess) return null;

    const navItemClass = (path: string) =>
        `flex items-center gap-4 px-4 py-3 rounded text-sm font-medium transition-all select-none ${isActiveRoute(path)
            ? "bg-state-selected text-primary border-s-2 border-primary"
            : "text-text-body hover:text-text-heading hover:bg-state-hover border-s-2 border-transparent"
        }`;

    return (
        <>
            <div
                onClick={closeSidebar}
                className={`fixed inset-0 z-40 bg-foreground/10 backdrop-blur-sm transition-opacity duration-400 ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
                aria-hidden="true"
            />

            <aside
                className={`fixed top-0 start-0 h-full w-[85vw] max-w-[320px] sm:w-80 sm:max-w-none z-50 bg-surface-raised border-e border-border shadow-2xl flex flex-col transform transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1) ${isOpen ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full"
                    }`}
            >
                <div className="h-16 md:h-24 px-6 border-b border-border flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="text-xl font-heading font-semibold text-text-heading tracking-tight">
                            {t('nav.musePortal', 'Admin Portal')}
                        </span>
                    </div>

                    <button
                        onClick={closeSidebar}
                        className="h-8 w-8 rounded flex items-center justify-center text-text-caption hover:text-text-heading hover:bg-state-hover transition-colors active:scale-95"
                        aria-label={t('common.closeSidebar', 'Close sidebar')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    <div className="px-4 py-3 text-[11px] font-semibold text-text-caption uppercase tracking-[0.1em]">
                        {t('nav.curation', 'Espace Public')}
                    </div>

                    <Link to="/" onClick={closeSidebar} className={navItemClass("/")}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        {t('nav.home', 'Accueil')}
                    </Link>

                    <Link to="/catalog" onClick={closeSidebar} className={navItemClass("/catalog")}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m7.5 4.27 9 5.15" />
                            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                            <path d="m3.3 7 8.7 5 8.7-5" />
                            <path d="M12 22V12" />
                        </svg>
                        {t('nav.catalog', 'Catalogue')}
                    </Link>

                    <Link to="/about" onClick={closeSidebar} className={navItemClass("/about")}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 16v-4" />
                            <path d="M12 8h.01" />
                        </svg>
                        {t('nav.about', 'À propos')}
                    </Link>

                    <Link to="/contact" onClick={closeSidebar} className={navItemClass("/contact")}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <rect width="20" height="16" x="2" y="4" rx="2" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                        {t('nav.contact', 'Contact')}
                    </Link>

                    <div className="h-px bg-border my-4 mx-4" />

                    <div className="px-4 py-3 text-[11px] font-semibold text-text-caption uppercase tracking-[0.1em]">
                        {t('nav.administration', 'Administration')}
                    </div>

                    <Link
                        to="/admin"
                        onClick={closeSidebar}
                        className={navItemClass("/admin")}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <rect width="7" height="9" x="3" y="3" rx="1" />
                            <rect width="7" height="5" x="14" y="3" rx="1" />
                            <rect width="7" height="9" x="14" y="12" rx="1" />
                            <rect width="7" height="5" x="3" y="16" rx="1" />
                        </svg>
                        {t('nav.backofficeDashboard', 'Executive Dashboard')}
                    </Link>

                    <PermissionGuard requiredPermission="Permissions.VisitorSubmissions.View">
                        <Link
                            to="/admin/submissions"
                            onClick={closeSidebar}
                            className={navItemClass("/admin/submissions")}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                                <polyline points="22,6 12,13 2,6" />
                            </svg>
                            {t('nav.visitorSubmissions', 'Inquiries & Leads')}
                        </Link>
                    </PermissionGuard>

                    <PermissionGuard requiredPermissions={["Permissions.Catalog.View", "Permissions.RealEstate.View"]}>
                        <Link
                            to="/admin/catalog"
                            onClick={closeSidebar}
                            className={navItemClass("/admin/catalog")}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                                <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                                <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                                <path d="M10 6h4" />
                                <path d="M10 10h4" />
                                <path d="M10 14h4" />
                                <path d="M10 18h4" />
                            </svg>
                            {t('nav.catalogManagement', 'Catalog & Solutions')}
                        </Link>
                    </PermissionGuard>

                    <Link to="/profile" onClick={closeSidebar} className={navItemClass("/profile")}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                        {t('nav.accountSettings', 'Account Settings')}
                    </Link>
                </nav>

                <div className="p-4 border-t border-border bg-surface-raised shrink-0">
                    <PermissionGuard requiredPermissions={["Permissions.Settings.View", "Permissions.Users.View", "Permissions.Audits.View"]}>
                        <Link
                            to="/admin/vitrine"
                            onClick={closeSidebar}
                            className={navItemClass("/admin/vitrine")}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                                <path d="M2 12h20" />
                            </svg>
                            {t('nav.vitrine', 'Public Storefront & Content')}
                        </Link>
                    </PermissionGuard>
                </div>

                {user && (
                    <div className="p-5 border-t border-border bg-surface flex items-center gap-4 shrink-0">
                        <div className="h-10 w-10 rounded bg-[#e0ddd5] border border-primary/20 text-primary flex items-center justify-center font-heading font-bold text-lg shrink-0">
                            {user.firstName?.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-semibold text-text-heading truncate">
                                {user.firstName} {user.lastName}
                            </div>
                            <div className="text-xs text-text-caption truncate">
                                {user.email}
                            </div>
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
}