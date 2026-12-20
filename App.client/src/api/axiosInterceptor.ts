import axios from 'axios';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import { useDebugStore } from '@/stores/DebugStore';
import { useLanguageStore } from '@/stores/language.store';

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
    const lang = useLanguageStore.getState().language || 'fr';
    config.headers = config.headers || {};
    config.headers['X-App-Language'] = lang;
    return config;
});

apiClient.interceptors.response.use(
    (response) => {
        if (import.meta.env.DEV) {
            useDebugStore.getState().addLog({
                method: response.config.method?.toUpperCase() || 'UNKNOWN',
                url: response.config.url || 'Unknown URL',
                status: response.status,
                data: response.data,
                type: 'success'
            });
        }
        return response;
    },
    async (error) => {
        const authStore = useAuthStore.getState();
        const requestUrl = error.config?.url || 'Unknown URL';
        const requestMethod = error.config?.method?.toUpperCase() || 'UNKNOWN';
        const status = error.response?.status;
        const wwwAuthenticate = error.response?.headers?.['www-authenticate'] || error.response?.headers?.['Www-Authenticate'] || 'None';

        if (import.meta.env.DEV) {
            useDebugStore.getState().addLog({
                method: requestMethod,
                url: requestUrl,
                status: status,
                type: 'error',
                data: {
                    message: error.message,
                    axiosData: error.response?.data,
                    aspNetCoreReason: wwwAuthenticate
                }
            });
        }

        // Extract backend error from RFC 7807 ProblemDetails
        const backendError = error.response?.data?.detail
            || error.response?.data?.message
            || error.response?.data?.title
            || (status === 403 ? "Access Denied: You do not have the required permissions for this action." : error.message);

        error.message = backendError;

        // On 401, clear local session; only force-redirect to /login if on a protected route
        if (status === 401) {
            if (authStore.isAuthenticated) {
                // Clear local state FIRST to prevent interceptor loops
                authStore.logout();

                try {
                    // Await backend logout to clear httpOnly cookie reliably
                    await apiClient.post('/auth/logout');
                } catch {
                    // Suppress network errors during logout phase
                } finally {
                    const publicPaths = ['/', '/catalog', '/about', '/actualites', '/contact', '/login', '/register', '/forgot-password', '/reset-password'];
                    const currentPath = window.location.pathname;
                    const isPublicPath = publicPaths.some(p => p === '/' ? currentPath === '/' : currentPath.startsWith(p));
                    if (!isPublicPath) {
                        window.location.href = `/login?error=${encodeURIComponent(backendError)}`;
                    }
                }
            }
        }

        return Promise.reject(error);
    }
);
export default apiClient;