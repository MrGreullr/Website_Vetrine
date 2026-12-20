import { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import { authApi } from '@/features/authentication/API/authAPI';

export default function UserDropdown() {
    const { t } = useTranslation();
    const { user } = useAuthStore();

    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const hasManagementAccess = useMemo(() => {
        if (!user) return false;
        const isSuperAdmin = user.roles?.includes("Admin");
        const hasUserView = user.permissions?.includes("Permissions.Users.View");
        const hasRoleView = user.permissions?.includes("Permissions.Roles.View");
        return isSuperAdmin || hasUserView || hasRoleView;
    }, [user]);

    const initials = user
        ? `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`.toUpperCase()
        : 'U';

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = async () => {
        setIsDropdownOpen(false);
        await authApi.logout();
    };

    return (
        <div className="relative ltr:ml-2 rtl:mr-2" ref={dropdownRef}>
            <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded bg-primary text-primary-foreground font-heading font-semibold text-sm transition-all duration-300 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
                aria-label={t('userDropdown.openUserMenu', 'Ouvrir le menu utilisateur')}
            >
                {initials}
            </button>

            {isDropdownOpen && (
                <div className="absolute ltr:right-0 rtl:left-0 mt-3 w-64 ltr:origin-top-right rtl:origin-top-left bg-popover border border-border rounded shadow-lg overflow-hidden animate-slide-up z-50">
                    <div className="px-5 py-4 border-b border-border bg-surface">
                        <div className="flex items-center gap-3">
                            <div className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded bg-primary text-primary-foreground font-heading font-bold text-lg">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-text-heading truncate">
                                    {user?.firstName} {user?.lastName}
                                </p>
                                <p className="text-xs text-text-caption truncate mt-0.5">
                                    {user?.email}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="p-3 flex flex-col gap-1">
                        <Link
                            to="/profile"
                            onClick={() => setIsDropdownOpen(false)}
                            className="px-3 py-2 text-sm text-text-body hover:bg-state-hover hover:text-text-heading rounded transition-colors flex items-center gap-3 font-medium"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                            {t('userDropdown.myProfile', 'Mon Profil')}
                        </Link>

                        {hasManagementAccess && (
                            <Link
                                to="/admin"
                                onClick={() => setIsDropdownOpen(false)}
                                className="px-3 py-2 text-sm text-text-body hover:bg-state-hover hover:text-text-heading rounded transition-colors flex items-center gap-3 font-medium"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                    <rect width="7" height="9" x="3" y="3" rx="1" />
                                    <rect width="7" height="5" x="14" y="3" rx="1" />
                                    <rect width="7" height="9" x="14" y="12" rx="1" />
                                    <rect width="7" height="5" x="3" y="16" rx="1" />
                                </svg>
                                {t('userDropdown.adminPanel', 'Backoffice CRM')}
                            </Link>
                        )}

                        <div className="h-px bg-border my-2 mx-1"></div>

                        <button
                            onClick={handleLogout}
                            className="px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded transition-colors flex items-center gap-3 text-start w-full font-medium"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" /></svg>
                            {t('userDropdown.signOut', 'Se déconnecter')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}