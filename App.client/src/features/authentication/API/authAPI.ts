import apiClient from '@/api/axiosInterceptor';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import type {
    LoginRequest,
    TwoFactorLoginRequest,
    RegisterRequest,
    AuthResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    CurrentUserProfile,
    TwoFactorSetupResponse,
    TwoFactorEnableResponse,
    UserSession,
    WebAuthnCredentialSummary,
    WebAuthnRegisterOptions,
    WebAuthnAssertionOptions
} from '@/types/AuthTypes';

export const authApi = {
    login: async (credentials: LoginRequest): Promise<AuthResponse> => {
        const response = await apiClient.post<AuthResponse>('/auth/login', credentials);
        const authData = response.data;

        if (authData.requiresTwoFactor) {
            return authData;
        }

        const email = authData.email || '';
        const firstName = authData.firstName || 'User';
        const lastName = authData.lastName || '';
        const isSuccess = authData.isSuccess;
        const roles = authData.roles || [];
        const permissions = authData.permissions || [];

        if (isSuccess) {
            useAuthStore.getState().setCredentials({
                id: authData.userId,
                email,
                firstName,
                lastName,
                roles,
                permissions,
                requiresTwoFactorSetup: authData.requiresTwoFactorSetup
            });
        } else {
            throw new Error("Login failed. Please check your credentials.");
        }

        return authData;
    },

    loginTwoFactor: async (payload: TwoFactorLoginRequest): Promise<AuthResponse> => {
        const response = await apiClient.post<AuthResponse>('/auth/login-2fa', payload);
        const authData = response.data;

        if (authData.isSuccess) {
            useAuthStore.getState().setCredentials({
                id: authData.userId,
                email: authData.email || '',
                firstName: authData.firstName || 'User',
                lastName: authData.lastName || '',
                roles: authData.roles || [],
                permissions: authData.permissions || [],
                requiresTwoFactorSetup: authData.requiresTwoFactorSetup
            });
        }

        return authData;
    },

    register: async (data: RegisterRequest): Promise<AuthResponse> => {
        const response = await apiClient.post<AuthResponse>('/auth/register', data);
        const { userId, email, firstName, lastName, isSuccess, roles, permissions } = response.data;

        if (isSuccess) {
            useAuthStore.getState().setCredentials({
                id: userId,
                email,
                firstName,
                lastName,
                roles: roles || [],
                permissions: permissions || []
            });
        }

        return response.data;
    },

    logout: async (): Promise<void> => {
        try {
            await apiClient.post('/auth/logout');
        } finally {
            useAuthStore.getState().logout();
            window.location.href = '/login';
        }
    },

    forgotPassword: async (data: ForgotPasswordRequest): Promise<void> => {
        await apiClient.post('/auth/forgot-password', data);
    },

    resetPassword: async (data: ResetPasswordRequest): Promise<void> => {
        await apiClient.post('/auth/reset-password', data);
    },

    getMe: async (): Promise<CurrentUserProfile> => {
        const response = await apiClient.get<CurrentUserProfile>('/auth/me');
        return response.data;
    },

    updateProfile: async (payload: {
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber?: string;
        profilePictureUrl?: string;
        profilePictureMediaAssetId?: string;
        jobTitle?: string;
        department?: string;
        region?: string;
        bio?: string;
    }): Promise<void> => {
        await apiClient.put('/auth/profile', payload);
    },

    changePassword: async (payload: {
        currentPassword: string;
        newPassword: string;
        twoFactorCode?: string;
    }): Promise<void> => {
        await apiClient.post('/auth/change-password', payload);
    },

    setupTwoFactor: async (): Promise<TwoFactorSetupResponse> => {
        const response = await apiClient.post<TwoFactorSetupResponse>('/auth/2fa/setup');
        return response.data;
    },

    enableTwoFactor: async (code: string): Promise<TwoFactorEnableResponse> => {
        const response = await apiClient.post<TwoFactorEnableResponse>('/auth/2fa/enable', { code });
        return response.data;
    },

    regenerateRecoveryCodes: async (code: string): Promise<{ recoveryCodes: string[] }> => {
        const response = await apiClient.post<{ recoveryCodes: string[] }>('/auth/2fa/recovery-codes', { code });
        return response.data;
    },

    disableTwoFactor: async (code: string): Promise<void> => {
        await apiClient.post('/auth/2fa/disable', { code });
    },

    getSessions: async (): Promise<UserSession[]> => {
        const response = await apiClient.get<UserSession[]>('/auth/sessions');
        return response.data;
    },

    revokeSession: async (sessionId: string): Promise<void> => {
        await apiClient.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
    },

    registerHardwareToken: async (payload: {
        tokenName: string;
        keyId?: string;
        twoFactorCode?: string;
    }): Promise<void> => {
        await apiClient.post('/auth/hardware-token', payload);
    },

    unregisterHardwareToken: async (twoFactorCode?: string): Promise<void> => {
        await apiClient.post('/auth/hardware-token/unbind', { twoFactorCode });
    },

    // --- FIDO2 / W3C WebAuthn Passkeys & Hardware Keys ---
    getWebAuthnKeys: async (): Promise<WebAuthnCredentialSummary[]> => {
        const response = await apiClient.get<WebAuthnCredentialSummary[]>('/auth/webauthn/keys');
        return response.data;
    },

    getWebAuthnRegisterOptions: async (): Promise<WebAuthnRegisterOptions> => {
        const response = await apiClient.post<WebAuthnRegisterOptions>('/auth/webauthn/register/options');
        return response.data;
    },

    completeWebAuthnRegistration: async (payload: {
        challengeId: string;
        tokenName: string;
        credentialId: string;
        clientDataJson: string;
        attestationObject: string;
        transports?: string;
        twoFactorCode?: string;
    }): Promise<WebAuthnCredentialSummary> => {
        const response = await apiClient.post<WebAuthnCredentialSummary>('/auth/webauthn/register/complete', payload);
        return response.data;
    },

    deleteWebAuthnKey: async (keyId: string, twoFactorCode?: string): Promise<void> => {
        await apiClient.delete(`/auth/webauthn/keys/${keyId}`, {
            params: twoFactorCode ? { twoFactorCode } : undefined
        });
    },

    getWebAuthnLoginOptions: async (email?: string): Promise<WebAuthnAssertionOptions> => {
        const response = await apiClient.post<WebAuthnAssertionOptions>('/auth/webauthn/login/options', { email });
        return response.data;
    },

    completePasskeyLogin: async (payload: {
        challengeId: string;
        credentialId: string;
        clientDataJson: string;
        authenticatorData: string;
        signature: string;
    }): Promise<AuthResponse> => {
        const response = await apiClient.post<AuthResponse>('/auth/webauthn/login/complete', payload);
        const authData = response.data;
        if (authData.isSuccess) {
            useAuthStore.getState().setCredentials({
                id: authData.userId,
                email: authData.email || '',
                firstName: authData.firstName || 'User',
                lastName: authData.lastName || '',
                roles: authData.roles || [],
                permissions: authData.permissions || [],
                requiresTwoFactorSetup: authData.requiresTwoFactorSetup
            });
        }
        return authData;
    },

    completeTwoFactorWithHardwareKey: async (payload: {
        challengeId: string;
        credentialId: string;
        clientDataJson: string;
        authenticatorData: string;
        signature: string;
        twoFactorToken: string;
    }): Promise<AuthResponse> => {
        const response = await apiClient.post<AuthResponse>('/auth/webauthn/2fa/complete', payload);
        const authData = response.data;
        if (authData.isSuccess) {
            useAuthStore.getState().setCredentials({
                id: authData.userId,
                email: authData.email || '',
                firstName: authData.firstName || 'User',
                lastName: authData.lastName || '',
                roles: authData.roles || [],
                permissions: authData.permissions || [],
                requiresTwoFactorSetup: authData.requiresTwoFactorSetup
            });
        }
        return authData;
    }
};
