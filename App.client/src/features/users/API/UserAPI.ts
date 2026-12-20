import apiClient from '@/api/axiosInterceptor';
import type {
    UserDto,
    UpdateUserRolesDto,
    UpdateUserStatusDto,
    SetUserTimeoutDto,
    RoleDto,
    CreateRoleDto,
    UpdateRoleDto,
    CreateUserDto,
    UpdateUserProfileDto,
    RolePermissionsDto,
    UpdateRolePermissionsDto,
    AdminHardwareTokenDto,
    AdminUserSessionDto
} from '@/types/UserTypes';

export const usersApi = {
    // --- USER MANAGEMENT ---
    getAllUsers: async (): Promise<UserDto[]> => {
        const response = await apiClient.get<UserDto[]>('/users');
        return response.data;
    },

    createUser: async (data: CreateUserDto): Promise<UserDto> => {
        const response = await apiClient.post<UserDto>('/users', data);
        return response.data;
    },

    updateUser: async (id: string, data: UpdateUserProfileDto): Promise<void> => {
        await apiClient.put(`/users/${id}`, data);
    },

    deleteUser: async (id: string): Promise<void> => {
        await apiClient.delete(`/users/${id}`);
    },

    getUserById: async (id: string): Promise<UserDto> => {
        const response = await apiClient.get<UserDto>(`/users/${id}`);
        return response.data;
    },

    updateUserRoles: async (id: string, data: UpdateUserRolesDto): Promise<void> => {
        await apiClient.put(`/users/${id}/roles`, data);
    },

    updateUserStatus: async (id: string, data: UpdateUserStatusDto): Promise<void> => {
        await apiClient.put(`/users/${id}/status`, data);
    },

    setUserTimeout: async (id: string, data: SetUserTimeoutDto): Promise<void> => {
        await apiClient.put(`/users/${id}/timeout`, data);
    },

    // --- HARDWARE SECURITY TOKENS & ACTIVE SESSIONS GOVERNANCE ---
    getAllHardwareTokens: async (): Promise<AdminHardwareTokenDto[]> => {
        const response = await apiClient.get<AdminHardwareTokenDto[]>('/users/admin/hardware-tokens');
        return response.data;
    },

    adminUnregisterHardwareToken: async (userId: string): Promise<void> => {
        await apiClient.delete(`/users/admin/hardware-tokens/${userId}`);
    },

    getAllActiveSessions: async (): Promise<AdminUserSessionDto[]> => {
        const response = await apiClient.get<AdminUserSessionDto[]>('/users/admin/active-sessions');
        return response.data;
    },

    adminRevokeSession: async (userId: string, sessionId: string): Promise<void> => {
        await apiClient.delete(`/users/admin/active-sessions/${userId}/${encodeURIComponent(sessionId)}`);
    },

    // --- DYNAMIC ROLE MANAGEMENT ---
    getAllRoles: async (): Promise<RoleDto[]> => {
        const response = await apiClient.get<RoleDto[]>('/roles');
        return response.data;
    },

    createRole: async (data: CreateRoleDto): Promise<RoleDto> => {
        const response = await apiClient.post<RoleDto>('/roles', data);
        return response.data;
    },

    updateRole: async (id: string, data: UpdateRoleDto): Promise<void> => {
        await apiClient.put(`/roles/${id}`, data);
        return;
    },

    deleteRole: async (id: string): Promise<void> => {
        await apiClient.delete(`/roles/${id}`);
    },

    // --- NEW: Granular Permission Mappings ---
    getRolePermissions: async (roleId: string): Promise<RolePermissionsDto> => {
        const response = await apiClient.get<RolePermissionsDto>(`/roles/${roleId}/permissions`);
        return response.data;
    },

    updateRolePermissions: async (roleId: string, data: UpdateRolePermissionsDto): Promise<void> => {
        await apiClient.put(`/roles/${roleId}/permissions`, data);
    },

    getAllAvailablePermissions: async (): Promise<Record<string, string[]>> => {
        const response = await apiClient.get<Record<string, string[]>>('/roles/permissions');
        return response.data;
    }
};