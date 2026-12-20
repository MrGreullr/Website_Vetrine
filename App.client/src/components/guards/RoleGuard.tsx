import React from 'react';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';

interface RoleGuardProps {
    allowedRoles: string[];
    children: React.ReactNode;
    fallback?: React.ReactNode; // Optional UI to show if access is denied
}

/**
 * A wrapper component that only renders its children if the authenticated user
 * has at least one of the roles specified in `allowedRoles`.
 */
export default function RoleGuard({ allowedRoles, children, fallback = null }: RoleGuardProps) {
    const user = useAuthStore((state) => state.user);

    // If there is no user, or the user has no roles, deny access
    if (!user || !user.roles || user.roles.length === 0) {
        return <>{fallback}</>;
    }

    // Check if the user's roles intersect with the allowed roles
    const hasRequiredRole = user.roles.some(role => allowedRoles.includes(role));

    if (!hasRequiredRole) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}