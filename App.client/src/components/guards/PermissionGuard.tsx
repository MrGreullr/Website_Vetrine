import React from 'react';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';

interface PermissionGuardProps {
    requiredPermission?: string;
    requiredPermissions?: string[];
    children: React.ReactNode;
    fallback?: React.ReactNode;
}

/**
 * Enterprise Guard component that conditionally renders its elements
 * if the currently logged-in user possesses the explicit permission claim(s).
 */
export default function PermissionGuard({ requiredPermission, requiredPermissions, children, fallback = null }: PermissionGuardProps) {
    const user = useAuthStore((state) => state.user);

    const isSuperAdmin = user?.roles?.includes('Admin') ?? false;
    const hasSingle = requiredPermission ? (user?.permissions?.includes(requiredPermission) ?? false) : false;
    const hasAnyMulti = requiredPermissions ? requiredPermissions.some(p => user?.permissions?.includes(p)) : false;

    const hasPermission = isSuperAdmin || hasSingle || hasAnyMulti;

    if (!hasPermission) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}