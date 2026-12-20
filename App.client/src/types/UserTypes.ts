export interface UserDto {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
    roles: string[];
    lockoutEnd: string | null;
    phoneNumber?: string;
    profilePictureUrl?: string;
    jobTitle?: string;
    department?: string;
    region?: string;
    twoFactorEnabled?: boolean;
    hardwareTokenBound?: boolean;
}
export interface CreateUserDto {
    email: string;
    firstName: string;
    lastName: string;
    password?: string;
    roles?: string[];
    jobTitle?: string;
    department?: string;
    region?: string;
    phoneNumber?: string;
}

export interface UpdateUserProfileDto {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    jobTitle?: string;
    department?: string;
    region?: string;
}

export interface UpdateUserRolesDto {
    roles: string[];
}

export interface UpdateUserStatusDto {
    isActive: boolean;
}

export interface SetUserTimeoutDto {
    lockoutEnd: string | null;
}

export interface RoleDto {
    id: string;
    name: string;
    isSystemRole: boolean;
}

export interface CreateRoleDto {
    name: string;
}

export interface UpdateRoleDto {
    name: string;
}
export interface RolePermissionsDto {
    roleId: string;
    roleName: string;
    permissions: string[];
}

export interface UpdateRolePermissionsDto {
    permissions: string[];
}

export interface AdminHardwareTokenDto {
    userId: string;
    userName: string;
    userEmail: string;
    userRole?: string;
    tokenName: string;
    keyId?: string;
    boundAt?: string;
}

export interface AdminUserSessionDto {
    userId: string;
    userName: string;
    userEmail: string;
    userRole?: string;
    id: string;
    device: string;
    location: string;
    current: boolean;
    time: string;
}