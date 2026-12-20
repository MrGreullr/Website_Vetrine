import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';

export default function ProtectedRoute() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}