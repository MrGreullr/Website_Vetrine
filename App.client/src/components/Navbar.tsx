import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FileEdit, Key, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import Logo from "./ui/Logo";
import { useAuthStore } from "@/features/authentication/stores/AuthStore";
import UserDropdown from "./UserDropdown";
import HamburgerButton from "@/components/ui/HamburgerButton";
import { NotificationBell } from "@/components/Notifications/NotificationBell";
import LanguageSwitcher from "./LanguageToggle";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useDialogStore } from "@/stores/dialog.store";

interface NavbarProps {
    isSidebarOpen?: boolean;
    toggleSidebar?: () => void;
    hasManagementAccess?: boolean;
}

export default function Navbar({
    isSidebarOpen = false,
    toggleSidebar,
    hasManagementAccess = false,
}: NavbarProps) {
    const { t } = useTranslation();
    const location = useLocation();
    const { isAuthenticated } = useAuthStore();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const navLinks = [
        { path: "/", label: t("nav.home", "Accueil") },
        { path: "/catalog", label: t("nav.catalog", "Catalogue") },
        { path: "/about", label: t("nav.about", "À propos") },
        { path: "/actualites", label: t("nav.news", "Actualités") },
        { path: "/contact", label: t("nav.contact", "Contact") },
    ];

    const isLinkActive = (path: string) => {
        if (path === "/") {
            return location.pathname === "/";
        }
        return location.pathname.startsWith(path);
    };

    return (
        <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border-subtle shadow-xs transition-all duration-300">
            <div className="h-16 md:h-20 w-full max-w-[1600px] mx-auto px-2.5 sm:px-4 md:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-1.5 sm:gap-2 md:gap-4">

                {/* LEFT: Hamburger + Logo & Language / Theme Toggle */}
                <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 min-w-0 shrink-0">
                    <HamburgerButton
                        isOpen={isSidebarOpen}
                        onClick={toggleSidebar || (() => { })}
                        isVisible={isAuthenticated && hasManagementAccess && !!toggleSidebar}
                    />

                    <Logo />

                    {/* Language & Theme Switcher */}
                    <div className="hidden sm:flex items-center gap-2 ps-2.5 md:ps-3 border-s border-border-subtle">
                        <ThemeToggle variant="icon" />
                        <LanguageSwitcher />
                    </div>
                </div>

                {/* CENTER: Desktop Navigation Links */}
                <nav className="hidden lg:flex items-center gap-4 xl:gap-6">
                    {navLinks.map((link) => {
                        const active = isLinkActive(link.path);
                        return (
                            <Link
                                key={link.label}
                                to={link.path}
                                className={`whitespace-nowrap text-xs font-semibold uppercase tracking-widest py-1 transition-all duration-200 border-b-2 ${active
                                    ? "text-primary border-primary font-bold"
                                    : "text-text-caption border-transparent hover:text-text-heading"
                                    }`}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* RIGHT: CTAs & User Options */}
                <div className="flex items-center gap-1 sm:gap-2 md:gap-3 shrink-0">
                    {/* Submit Inquiry / Application CTA */}
                    <button
                        type="button"
                        onClick={() => useDialogStore.getState().openApplication()}
                        title={t("nav.submitApplication", "Faire une demande")}
                        className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold text-text-heading hover:text-primary hover:bg-surface-floating px-2.5 xl:px-3 py-2 rounded-xl border border-border/40 transition-all cursor-pointer shrink-0"
                    >
                        <FileEdit className="w-4 h-4 text-primary shrink-0" />
                        <span className="hidden 2xl:inline whitespace-nowrap">{t("nav.submitApplication", "Faire une demande")}</span>
                    </button>

                    {/* Portal / Management Space Button (desktop/tablet bar; inside mobile drawer on < sm) */}
                    {isAuthenticated ? (
                        <Link
                            to="/admin"
                            className="hidden sm:inline-flex items-center gap-2 text-xs font-bold text-primary-foreground bg-primary hover:brightness-110 px-3 py-2 rounded-xl transition-all shadow-sm shadow-primary/20 shrink-0 whitespace-nowrap"
                        >
                            <Key className="w-4 h-4 shrink-0" />
                            <span>{t("nav.portalConnected", "Backoffice")}</span>
                        </Link>
                    ) : (
                        <Link
                            to="/login"
                            className="hidden sm:inline-flex items-center gap-2 text-xs font-bold text-primary-foreground bg-primary hover:brightness-110 px-3 md:px-4 py-2 rounded-xl transition-all shadow-sm shadow-primary/20"
                        >
                            <Key className="w-4 h-4" />
                            <span>{t("nav.portal", "Portail")}</span>
                        </Link>
                    )}

                    {/* Authenticated-only Elements */}
                    {isAuthenticated && (
                        <div className="flex items-center gap-1 md:gap-2 md:ms-1">
                            <NotificationBell />
                            <UserDropdown />
                        </div>
                    )}

                    {/* Mobile Navigation Menu Toggle */}
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="lg:hidden min-h-[44px] min-w-[44px] p-2 ms-1 flex items-center justify-center text-text-caption hover:text-primary transition-colors cursor-pointer"
                        aria-label={t('common.toggleNav', 'Toggle navigation menu')}
                        aria-expanded={isMobileMenuOpen}
                    >
                        {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation Drawer Backdrop & Sheet */}
            {isMobileMenuOpen && (
                <div 
                    className="fixed inset-0 top-[64px] md:top-[80px] bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}
            <div
                className={`lg:hidden absolute top-[64px] md:top-[80px] start-0 w-full bg-background/98 backdrop-blur-2xl border-b border-border-subtle shadow-2xl overflow-y-auto transition-all duration-300 ease-out z-50 ${isMobileMenuOpen ? 'max-h-[85vh] opacity-100 py-5' : 'max-h-0 opacity-0 py-0 overflow-hidden pointer-events-none'
                    }`}
            >
                <nav className="flex flex-col px-4 sm:px-6 gap-2">
                    {navLinks.map((link) => {
                        const active = isLinkActive(link.path);
                        return (
                            <Link
                                key={link.label}
                                to={link.path}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={`min-h-[48px] flex items-center text-sm font-semibold uppercase tracking-widest px-3 rounded-xl transition-all ${active
                                    ? "bg-primary/15 text-primary font-bold"
                                    : "text-text-caption hover:bg-surface-raised hover:text-text-heading"
                                    }`}
                            >
                                {link.label}
                            </Link>
                        );
                    })}

                    {/* Mobile CTA for Application Dialog */}
                    <button
                        type="button"
                        onClick={() => {
                            setIsMobileMenuOpen(false);
                            useDialogStore.getState().openApplication();
                        }}
                        className="min-h-[48px] flex items-center gap-3 text-sm font-semibold text-text-heading hover:text-primary px-3 rounded-xl hover:bg-surface-raised transition-colors mt-2"
                    >
                        <FileEdit className="w-4 h-4 text-primary shrink-0" />
                        <span>{t("nav.submitApplication", "Faire une demande")}</span>
                    </button>

                    {/* Mobile Portal / Backoffice CTA */}
                    <Link
                        to={isAuthenticated ? "/admin" : "/login"}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="sm:hidden min-h-[48px] flex items-center justify-center gap-2 text-sm font-bold text-primary-foreground bg-primary hover:brightness-110 px-4 rounded-xl transition-all shadow-sm mt-1"
                    >
                        <Key className="w-4 h-4 shrink-0" />
                        <span>{isAuthenticated ? t("nav.portalConnected", "Backoffice") : t("nav.portal", "Portail")}</span>
                    </Link>

                    {/* Mobile Theme & Language Switcher (wraps cleanly on 360px widths) */}
                    <div className="mt-4 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3 px-1">
                        <ThemeToggle variant="segmented" />
                        <LanguageSwitcher />
                    </div>
                </nav>
            </div>
        </header>
    );
}
