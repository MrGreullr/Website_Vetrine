import { useState, useMemo, useEffect, useRef, lazy, Suspense } from "react";
import { Outlet } from "react-router-dom";
import { OuedknissIcon, TikTokIcon, LinkedInIcon } from "@/components/icons";
import Navbar from "./Navbar";
import { AppFooter } from "./AppFooter";
import { useAuthStore } from "@/features/authentication/stores/AuthStore";
import { useLanguageStore } from "@/stores/language.store";
import { useTranslation } from "react-i18next";
import { MessageCircle, X } from "lucide-react";
import { useDialogStore } from "@/stores/dialog.store";
import { useSiteSettings } from "@/features/settings/useSiteSettings";
import MetaPixelTracker from "@/components/analytics/MetaPixelTracker";

const Sidebar = lazy(() => import("./Sidebar"));
const VisitorSubmissionDialog = lazy(() =>
    import("@/Pages/VisitorSubmissions/components/VisitorSubmissionDialog").then(m => ({ default: m.VisitorSubmissionDialog }))
);
const ApplicationDialog = lazy(() =>
    import("@/Pages/VisitorSubmissions/components/ApplicationDialog").then(m => ({ default: m.ApplicationDialog }))
);

export default function Layout() {
    const { isAuthenticated, user } = useAuthStore();
    const { language, direction } = useLanguageStore();
    const { i18n } = useTranslation();
    const { companyInfo } = useSiteSettings();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
    // Sync HTML document direction and i18n language attributes
    useEffect(() => {
        i18n.changeLanguage(language);
        document.documentElement.dir = direction;
        document.documentElement.lang = language;
    }, [language, direction, i18n]);

    // Guard evaluated to determine visibility of administrative management tools
    const hasManagementAccess = useMemo(() => {
        if (!isAuthenticated || !user) return false;
        const isSuperAdmin = user.roles?.includes("Admin");
        const hasUserView = user.permissions?.includes("Permissions.Users.View");
        const hasRoleView = user.permissions?.includes("Permissions.Roles.View");
        return isSuperAdmin || hasUserView || hasRoleView;
    }, [isAuthenticated, user]);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
    const closeSidebar = () => setIsSidebarOpen(false);

    const { 
        isContactOpen, 
        closeContact, 
        isApplicationOpen, 
        closeApplication,
        defaultBuilding
    } = useDialogStore();

    const { t } = useTranslation();
    const [isContactExpanded, setIsContactExpanded] = useState(false);
    const dockRef = useRef<HTMLElement | null>(null);

    // Auto-retract dock on click outside or on Escape key
    useEffect(() => {
        if (!isContactExpanded) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
                setIsContactExpanded(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsContactExpanded(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isContactExpanded]);

    return (
        <div className="relative min-h-screen flex flex-col bg-background" dir={direction}>
            <MetaPixelTracker />
            <Navbar isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} hasManagementAccess={hasManagementAccess} />
            {isAuthenticated && hasManagementAccess && (
                <Suspense fallback={null}>
                    <Sidebar isOpen={isSidebarOpen} closeSidebar={closeSidebar} user={user} hasAccess={hasManagementAccess} />
                </Suspense>
            )}

            <main className="flex-1 w-full pt-16 md:pt-20 transition-all duration-300">
                <Outlet />
            </main>

            <AppFooter />

            {/* Collapsed Floating Trigger (saves screen real estate on phones, laptops, and desktop) */}
            {!isContactExpanded && (
                <button
                    onClick={() => setIsContactExpanded(true)}
                    aria-expanded={false}
                    aria-label={t('floatingDock.toggleOpen', 'Ouvrir les options de contact')}
                    title={t('floatingDock.inquiryForm', 'Contact & Réseaux')}
                    className="fixed bottom-6 end-6 z-40 w-12 h-12 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center shadow-[0_8px_30px_rgba(0,0,0,0.4)] border border-secondary/40 hover:scale-110 active:scale-95 transition-all cursor-pointer group"
                >
                    <MessageCircle className="w-5 h-5" />
                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-primary-hover animate-pulse" />
                </button>
            )}

            {/* Floating Social Media & Contact Dock (Expanded only on user request, retracts easily) */}
            {isContactExpanded && (
                <aside 
                    ref={dockRef}
                    aria-label={t('floatingDock.ariaLabel', 'Canaux de contact direct')}
                    className="fixed bottom-6 end-6 z-40 flex flex-col items-center gap-2.5 p-2 rounded-full bg-primary-hover/95 dark:bg-black/95 backdrop-blur-xl border border-secondary/30 shadow-[0_12px_36px_rgba(0,0,0,0.5)] animate-fade-in transition-all duration-300"
                >
                    {/* WhatsApp Bubble */}
                    <a
                        href={companyInfo.whatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('floatingDock.whatsapp', 'Discuter sur WhatsApp')}
                        title={t('floatingDock.whatsapp', 'Discuter sur WhatsApp')}
                        className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white flex items-center justify-center transition-all hover:scale-110 shadow-md group"
                        onClick={() => setIsContactExpanded(false)}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                        </svg>
                    </a>

                    {/* Facebook Bubble */}
                    <a
                        href={companyInfo.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('floatingDock.facebook', 'Rejoindre sur Facebook')}
                        title={t('floatingDock.facebook', 'Rejoindre sur Facebook')}
                        className="w-10 h-10 rounded-full bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center transition-all hover:scale-110 shadow-md group"
                        onClick={() => setIsContactExpanded(false)}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                        </svg>
                    </a>

                    {/* Instagram Bubble */}
                    <a
                        href={companyInfo.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('floatingDock.instagram', 'Suivre sur Instagram')}
                        title={t('floatingDock.instagram', 'Suivre sur Instagram')}
                        className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 hover:brightness-110 text-white flex items-center justify-center transition-all hover:scale-110 shadow-md group"
                        onClick={() => setIsContactExpanded(false)}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                        </svg>
                    </a>

                    {/* LinkedIn Bubble */}
                    {companyInfo.linkedin && (
                        <a
                            href={companyInfo.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t('floatingDock.linkedin', 'Rejoindre sur LinkedIn')}
                            title={t('floatingDock.linkedin', 'LinkedIn')}
                            className="w-10 h-10 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white flex items-center justify-center transition-all hover:scale-110 shadow-md group"
                            onClick={() => setIsContactExpanded(false)}
                        >
                            <LinkedInIcon className="w-4 h-4 text-white" />
                        </a>
                    )}

                    {/* TikTok Bubble */}
                    {companyInfo.tiktok && (
                        <a
                            href={companyInfo.tiktok}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t('floatingDock.tiktok', 'Suivre sur TikTok')}
                            title={t('floatingDock.tiktok', 'Suivre sur TikTok')}
                            className="w-10 h-10 rounded-full bg-neutral-900 hover:bg-black text-white flex items-center justify-center transition-all hover:scale-110 shadow-md group border border-white/10"
                            onClick={() => setIsContactExpanded(false)}
                        >
                            <TikTokIcon className="w-4 h-4 text-white" />
                        </a>
                    )}

                    {/* Ouedkniss Marketplace Bubble */}
                    {companyInfo.ouedkniss && (
                        <a
                            href={companyInfo.ouedkniss}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t('floatingDock.ouedkniss', 'Boutique Ouedkniss')}
                            title={t('floatingDock.ouedkniss', 'Store')}
                            className="w-10 h-10 rounded-full bg-white hover:bg-neutral-50 text-neutral-800 flex items-center justify-center transition-all hover:scale-110 shadow-md group border border-border-subtle p-2"
                            onClick={() => setIsContactExpanded(false)}
                        >
                            <OuedknissIcon className="w-5 h-5 object-contain" />
                        </a>
                    )}

                    <div className="w-6 h-px bg-white/20" />

                    {/* General Inquiry / Booking Modal Bubble */}
                    <button
                        onClick={() => {
                            useDialogStore.getState().openContact();
                            setIsContactExpanded(false);
                        }}
                        className="w-11 h-11 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center shadow-glow hover:scale-110 transition-all cursor-pointer"
                        aria-label={t('floatingDock.inquiryForm', 'Contact et Réservation')}
                        title={t('floatingDock.inquiryForm', 'Formulaire de Réservation / Contact')}
                    >
                        <MessageCircle className="w-5 h-5" />
                    </button>

                    {/* Collapse button (available on all devices) */}
                    <button
                        onClick={() => setIsContactExpanded(false)}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-all mt-1 cursor-pointer"
                        aria-label={t('floatingDock.toggleClose', 'Fermer les options de contact')}
                        title={t('floatingDock.toggleClose', 'Fermer')}
                    >
                        <X className="w-4 h-4" />
                    </button>
                </aside>
            )}

            {/* Lazy-loaded once triggered so public initial bundle stays lean */}
            {isContactOpen && (
                <Suspense fallback={null}>
                    <VisitorSubmissionDialog 
                        isOpen={isContactOpen} 
                        onClose={closeContact} 
                        defaultBuilding={defaultBuilding}
                    />
                </Suspense>
            )}
            {isApplicationOpen && (
                <Suspense fallback={null}>
                    <ApplicationDialog 
                        isOpen={isApplicationOpen} 
                        onClose={closeApplication} 
                    />
                </Suspense>
            )}
        </div>
    );
}
