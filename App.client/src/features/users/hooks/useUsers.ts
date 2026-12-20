import { useState, useEffect, useCallback } from "react";
import { usersApi } from "@/features/users/API/UserAPI";
import type { UserDto } from "@/types/UserTypes";
import type { AxiosError } from "axios";

export function useUsers(canView: boolean) {
    const [users, setUsers] = useState<UserDto[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(canView);
    const [error, setError] = useState<string | null>(null);

    // React 18 Idiomatic Fetch: Function declared inside the effect 
    useEffect(() => {
        if (!canView) return;

        let ignore = false;

        async function fetchInitialData() {
            try {
                const data = await usersApi.getAllUsers();
                // State updates are safely behind an await barrier
                if (!ignore) {
                    setUsers(data);
                    setError(null);
                    setIsLoading(false);
                }
            } catch (err: unknown) {
                if (!ignore) {
                    const axiosError = err as AxiosError<{ message: string }>;
                    setError(axiosError.response?.data?.message || "Failed to load users");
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
    const fetchUsers = useCallback(async () => {
        if (!canView) return;
        setIsLoading(true);
        try {
            const data = await usersApi.getAllUsers();
            setUsers(data);
            setError(null);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || "Failed to load users");
        } finally {
            setIsLoading(false);
        }
    }, [canView]);

    return {
        users,
        isLoading,
        error,
        fetchUsers,
    };
}