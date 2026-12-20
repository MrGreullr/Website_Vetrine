import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Suspense, lazy, useMemo, useEffect } from "react";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/guards/ProtectedRoute";
import GuestRoute from "@/components/guards/GuestRoute";
import HomePage from "@/Pages/Home/HomePage";

// Lazy-loaded Backoffice Hub
const AdminLayout = lazy(() => import("@/components/admin/AdminLayout"));
const AdminDashboardPage = lazy(() => import("@/Pages/Admin/Dashboard/AdminDashboardPage"));
const AdminMediaBackofficePage = lazy(() => import("@/Pages/Admin/Media/AdminMediaBackofficePage"));
const AdminUserManagementPage = lazy(() => import("@/Pages/Admin/Users/AdminUserManagementPage"));
const AppSettingsPage = lazy(() => import("@/Pages/Admin/Settings/AppSettingsPage"));
const AdminStoragePage = lazy(() => import("@/Pages/Admin/Storage/AdminStoragePage"));
const AdminArchivesPage = lazy(() => import("@/Pages/Admin/Archives/AdminArchivesPage"));
const CatalogManagementPage = lazy(() => import("@/Pages/Admin/Catalog/CatalogManagementPage"));
const VisitorSubmissionsPage = lazy(() => import("@/Pages/VisitorSubmissions/VisitorSubmissionsPage"));
const AdminAuditLogsPage = lazy(() => import("@/Pages/Admin/Audits/AdminAuditLogsPage"));
const ActualitesPage = lazy(() => import("@/Pages/Actualites/ActualitesPage"));
const MentionsLegalesPage = lazy(() => import("@/Pages/Legal/MentionsLegalesPage"));
const PrivacyPolicyPage = lazy(() => import("@/Pages/Legal/PrivacyPolicyPage"));
const NotFoundPage = lazy(() => import("@/Pages/NotFoundPage"));

const modules = import.meta.glob<{ default: React.ComponentType }>([
    "../Pages/**/*Page.tsx",
    "!../Pages/Home/HomePage.tsx"
]);

type RouteGuard = "public" | "protected" | "guest";

type RouteDef = {
    path: string;
    Component: React.ComponentType;
    guard: RouteGuard;
    isEager?: boolean;
};

const GUEST_PATHS = new Set(["/login", "/register", "/forgot-password", "/reset-password"]);

// SECURE-BY-DEFAULT: Explicitly declare allowed public paths.
// Any newly created page or unlisted route defaults to 'protected'.
const PUBLIC_PATHS = new Set([
    "/",
    "/catalog",
    "/catalog/:id",
    "/about",
    "/actualites",
    "/actualites/:slug",
    "/contact",
    "/mentions-legales",
    "/politique-de-confidentialite"
]);

// Explicit overrides for specific file paths
const CUSTOM_ROUTE_MAP: Record<string, string> = {
    "catalog-details": "catalog/:id"
};

const routes: RouteDef[] = [
    {
        path: "/",
        Component: HomePage,
        guard: "public",
        isEager: true,
    },
    ...Object.keys(modules)
    .filter(filePath => !filePath.includes("/Admin/"))
    .map((filePath): RouteDef => {
    let routePath = filePath
        .replace(/^\.\.\/Pages\//, "")
        .replace(/Page\.tsx$/, "")
        .replace(/([a-z])([A-Z])/g, "$1-$2")
        .toLowerCase();

    const parts = routePath.split("/");
    if (parts.length > 1 && parts[parts.length - 1] === parts[parts.length - 2]) {
        parts.pop();
    }

    if (parts[0] === "auth") parts.shift();

    routePath = parts.join("/");
    if (routePath === "home" || routePath === "") routePath = "";

    // Map custom routes if they exist in the dictionary
    if (CUSTOM_ROUTE_MAP[routePath]) {
        routePath = CUSTOM_ROUTE_MAP[routePath];
    }

    // Convert Next.js style bracket syntax (e.g., [id]) to React Router syntax (:id)
    routePath = routePath.replace(/\[(.*?)\]/g, ":$1");

    const fullPath = `/${routePath}`;

    // SECURE-BY-DEFAULT: Default to protected unless explicitly public or guest
    let guard: RouteGuard = "protected";

    if (GUEST_PATHS.has(fullPath)) {
        guard = "guest";
    } else if (PUBLIC_PATHS.has(fullPath) || fullPath === "/") {
        guard = "public";
    }

    if (fullPath === "/") {
        return {
            path: fullPath,
            Component: HomePage,
            guard: "public",
            isEager: true,
        };
    }

    return {
        path: fullPath,
        Component: lazy(modules[filePath]),
        guard,
    };
})];

function PageFallback() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-background transition-all duration-300">
            <div className="animate-pulse w-8 h-8 rounded-full bg-primary/40" />
        </div>
    );
}

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
    }, [pathname]);
    return null;
}

export default function AppRouter() {
    const { protectedRoutes, guestRoutes, publicRoutes } = useMemo(() => {
        return routes.reduce(
            (acc, route) => {
                if (route.guard === "protected") acc.protectedRoutes.push(route);
                else if (route.guard === "guest") acc.guestRoutes.push(route);
                else acc.publicRoutes.push(route);
                return acc;
            },
            {
                protectedRoutes: [] as RouteDef[],
                guestRoutes: [] as RouteDef[],
                publicRoutes: [] as RouteDef[],
            }
        );
    }, []);

    return (
        <Router>
            <ScrollToTop />
            <Routes>
                {/* 1. Public & Guest Routes wrapped in Public Vitrine Layout */}
                <Route element={<Layout />}>
                    {/* Public vitrine legacy & convenience redirects */}
                    <Route path="/residences" element={<Navigate to="/catalog" replace />} />
                    <Route path="/residences/:id" element={<Navigate to="/catalog" replace />} />
                    <Route path="/legal" element={<Navigate to="/mentions-legales" replace />} />
                    <Route path="/legal-notice" element={<Navigate to="/mentions-legales" replace />} />
                    <Route path="/privacy" element={<Navigate to="/politique-de-confidentialite" replace />} />
                    <Route path="/privacy-policy" element={<Navigate to="/politique-de-confidentialite" replace />} />
                    <Route
                        path="/actualites/:slug"
                        element={
                            <Suspense fallback={<PageFallback />}>
                                <ActualitesPage />
                            </Suspense>
                        }
                    />
                    <Route
                        path="/mentions-legales"
                        element={
                            <Suspense fallback={<PageFallback />}>
                                <MentionsLegalesPage />
                            </Suspense>
                        }
                    />
                    <Route
                        path="/politique-de-confidentialite"
                        element={
                            <Suspense fallback={<PageFallback />}>
                                <PrivacyPolicyPage />
                            </Suspense>
                        }
                    />

                    {/* Guest-only routes (redirect to / if already authenticated) */}
                    <Route element={<GuestRoute />}>
                        {guestRoutes.map(({ path, Component }) => (
                            <Route
                                key={path}
                                path={path}
                                element={
                                    <Suspense fallback={<PageFallback />}>
                                        <Component />
                                    </Suspense>
                                }
                            />
                        ))}
                    </Route>

                    {/* Standard Protected routes (Profile, Notifications, etc.) */}
                    <Route element={<ProtectedRoute />}>
                        {protectedRoutes.map(({ path, Component }) => (
                            <Route
                                key={path}
                                path={path}
                                element={
                                    <Suspense fallback={<PageFallback />}>
                                        <Component />
                                    </Suspense>
                                }
                            />
                        ))}
                    </Route>

                    {/* Public vitrine routes */}
                    {publicRoutes.map(({ path, Component, isEager }) => (
                        <Route
                            key={path}
                            path={path}
                            element={
                                isEager ? (
                                    <Component />
                                ) : (
                                    <Suspense fallback={<PageFallback />}>
                                        <Component />
                                    </Suspense>
                                )
                            }
                        />
                    ))}
                </Route>

                {/* 2. Enterprise CRM Backoffice Hub wrapped in AdminLayout */}
                <Route element={<ProtectedRoute />}>
                    <Route
                        path="/admin"
                        element={
                            <Suspense fallback={<PageFallback />}>
                                <AdminLayout />
                            </Suspense>
                        }
                    >
                        <Route
                            index
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminDashboardPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="submissions"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <VisitorSubmissionsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="catalog"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <CatalogManagementPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="residences"
                            element={<Navigate to="/admin/catalog" replace />}
                        />
                        <Route
                            path="media"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminMediaBackofficePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="vitrine"
                            element={<Navigate to="/admin/settings" replace />}
                        />
                        <Route
                            path="storage"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminStoragePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="archives"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminArchivesPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="settings"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AppSettingsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="users"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminUserManagementPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="access"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminUserManagementPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="audits"
                            element={
                                <Suspense fallback={<PageFallback />}>
                                    <AdminAuditLogsPage />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* 3. Transparent Backwards-Compatible Legacy Redirects */}
                    <Route path="/visitor-submissions" element={<Navigate to="/admin/submissions" replace />} />
                    <Route path="/real-estate/real-estate-management" element={<Navigate to="/admin/residences" replace />} />
                    <Route path="/settings" element={<Navigate to="/admin/vitrine" replace />} />
                    <Route path="/users/user-management" element={<Navigate to="/admin/users" replace />} />
                    <Route path="/audit-logs" element={<Navigate to="/admin/audits" replace />} />
                    <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />
                </Route>

                {/* 404 Catch-All Page */}
                <Route
                    path="*"
                    element={
                        <Suspense fallback={<PageFallback />}>
                            <NotFoundPage />
                        </Suspense>
                    }
                />
            </Routes>
        </Router>
    );
}
