export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    permissions: string[];
    requiresTwoFactorSetup?: boolean;
}

export interface AuthResponse {
    userId?: string;
    token?: string;
    email: string;
    firstName: string;
    lastName: string;
    isSuccess: boolean;
    requiresTwoFactor?: boolean;
    requiresTwoFactorSetup?: boolean;
    twoFactorToken?: string;
    roles: string[];
    permissions: string[];
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface TwoFactorLoginRequest {
    email: string;
    twoFactorToken: string;
    twoFactorCode: string;
    isRecoveryCode?: boolean;
}

export interface RegisterRequest {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
}

export interface ForgotPasswordRequest {
    email: string;
}

export interface ResetPasswordRequest {
    email: string;
    token: string;
    newPassword: string;
}

export interface CurrentUserProfile {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    profilePictureUrl?: string;
    profilePictureMediaAssetId?: string;
    jobTitle?: string;
    department?: string;
    region?: string;
    accountCode?: string;
    bio?: string;
    hardwareTokenBound: boolean;
    hardwareTokenName?: string;
    hardwareTokenBoundAt?: string;
    twoFactorEnabled: boolean;
    isActive: boolean;
    roles: string[];
    permissions: string[];
}

export interface TwoFactorSetupResponse {
    sharedKey: string;
    authenticatorUri: string;
    formattedKey: string;
}

export interface TwoFactorEnableResponse {
    enabled: boolean;
    recoveryCodes: string[];
}

export interface UserSession {
    id: string;
    device: string;
    location: string;
    current: boolean;
    time: string;
}

export interface WebAuthnCredentialSummary {
    id: string;
    name: string;
    credentialId: string;
    transports?: string;
    createdAt: string;
    lastUsedAt?: string;
}

export interface WebAuthnRegisterOptions {
    challenge: string;
    challengeId: string;
    rpId: string;
    rpName: string;
    userId: string;
    userName: string;
    userDisplayName: string;
    excludeCredentialIds: string[];
}

export interface WebAuthnAssertionOptions {
    challenge: string;
    challengeId: string;
    rpId: string;
    allowCredentialIds: string[];
}