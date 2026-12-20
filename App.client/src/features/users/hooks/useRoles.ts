import { useState, useEffect, useCallback } from "react";
import { usersApi } from "@/features/users/API/UserAPI";
import type { RoleDto } from "@/types/UserTypes";
import type { AxiosError } from "axios";

export function useRoles(canView: boolean) {
    const [roles, setRoles] = useState<RoleDto[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(canView);
    const [error, setError] = useState<string | null>(null);

    // React 18 Idiomatic Fetch: Function declared inside the effect 
    useEffect(() => {
        if (!canView) return;

        let ignore = false;

        async function fetchInitialData() {
            try {
                const data = await usersApi.getAllRoles();
                // State updates are safely behind an await barrier
                if (!ignore) {
                    setRoles(data);
                    setError(null);
                    setIsLoading(false);
                }
            } catch (err: unknown) {
                if (!ignore) {
                    const axiosError = err as AxiosError<{ message: string }>;
                    setError(axiosError.response?.data?.message || "Failed to load roles");
                    setIsLoading(false);
                }
            }
        }

        void fetchInitialData();

        return () => {
            ignore = true;
        };
    }, [canView]);

    // Manual refresh function exposed to components
    const fetchRoles = useCallback(async () => {
        if (!canView) return;
        setIsLoading(true);
        try {
            const data = await usersApi.getAllRoles();
            setRoles(data);
            setError(null);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || "Failed to load roles");
        } finally {
            setIsLoading(false);
        }
    }, [canView]);

    const createRole = useCallback(async (name: string) => {
        setError(null);
        try {
            const newRole = await usersApi.createRole({ name });
            setRoles((prev) => [...prev, newRole]);
            return true;
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || "Failed to create role");
            return false;
        }
    }, []);

    const deleteRole = useCallback(async (id: string) => {
        setError(null);
        try {
            await usersApi.deleteRole(id);
            setRoles((prev) => prev.filter((r) => r.id !== id));
            return true;
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || "Failed to delete role");
            return false;
        }
    }, []);

    return {
        roles,
        isLoading,
        error,
        fetchRoles,
        createRole,
        deleteRole,
    };
}