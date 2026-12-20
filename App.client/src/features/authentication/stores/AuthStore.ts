import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from "@/types/AuthTypes";

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    /** The backend auth payload does not always include the user id — accept its absence. */
    setCredentials: (user: Omit<User, 'id'> & { id?: string }) => void;
    logout: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isAuthenticated: false,

            setCredentials: (user: Omit<User, 'id'> & { id?: string }) =>
                set({
                    user: user as User,
                    isAuthenticated: true
                }),

            logout: () =>
                set({
                    user: null,
                    isAuthenticated: false
                }),
        }),
        {
            name: 'auth-storage', // unique name for localStorage key
        }
    )
);