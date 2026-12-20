import { useEffect, useState, useMemo, useCallback } from 'react';
import type { AxiosError } from 'axios';
import { usersApi } from '@/features/users/API/UserAPI';
import type { UserDto, RoleDto, CreateUserDto } from '@/types/UserTypes';
import PermissionGuard from '@/components/guards/PermissionGuard';
import UserTable from '@/Pages/Users/components/UserPresentationTable';
import UserEditModal from '@/Pages/Users/components/EditUserModel';
import UserTimeoutModal from '@/Pages/Users/components/UserTimeoutModal';
import RoleManagementTable from '@/Pages/Users/components/RoleManagementTable';
import RoleCreateModal from '@/Pages/Users/components/RoleCreateModal';
import UserCreateModal from '@/Pages/Users/components/UserCreateModal';
import RolePermissionEditModal from './components/RolePermissionEditModal';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import SeoHelmet from '@/components/seo/SeoHelmet';
import { seoConfig } from '@/lib/seo.config';

export interface UserManagementPageProps {
    embedded?: boolean;
}

export default function UserManagementPage({ embedded = false }: UserManagementPageProps) {
    const user = useAuthStore((state) => state.user);

    const isSuperAdmin = useMemo(() => user?.roles?.includes('Admin') ?? false, [user]);
    const canViewUsers = useMemo(() => isSuperAdmin || (user?.permissions?.includes('Permissions.Users.View') ?? false), [user, isSuperAdmin]);
    const canViewRoles = useMemo(() => isSuperAdmin || (user?.permissions?.includes('Permissions.Roles.View') ?? false), [user, isSuperAdmin]);

    const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
    const [error, setError] = useState<string | null>(null);

    const [users, setUsers] = useState<UserDto[]>([]);
    const [roles, setRoles] = useState<RoleDto[]>([]);

    const [isUsersLoading, setIsUsersLoading] = useState(true);
    const [isRolesLoading, setIsRolesLoading] = useState(true);

    const [userSearch, setUserSearch] = useState('');
    const [userDateFilter, setUserDateFilter] = useState('all');
    const [userPage, setUserPage] = useState(1);

    const [roleSearch, setRoleSearch] = useState('');

    const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
    const [isCreateRoleOpen, setIsCreateRoleOpen] = useState(false);
    const [isCreateSaving, setIsCreateSaving] = useState(false);

    const [editingUser, setEditingUser] = useState<UserDto | null>(null);
    const [isUserSaving, setIsUserSaving] = useState(false);

    const [timeoutUser, setTimeoutUser] = useState<UserDto | null>(null);
    const [isTimeoutSaving, setIsTimeoutSaving] = useState(false);

    const [permissionEditRole, setPermissionEditRole] = useState<RoleDto | null>(null);

    const fetchUsers = useCallback(async (showLoading = false) => {
        if (!canViewUsers) return;
        if (showLoading) setIsUsersLoading(true);
        try {
            const data = await usersApi.getAllUsers();
            setUsers(data);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de charger la liste des utilisateurs.');
        } finally {
            setIsUsersLoading(false);
        }
    }, [canViewUsers]);

    const fetchRoles = useCallback(async (showLoading = false) => {
        if (!canViewRoles) return;
        if (showLoading) setIsRolesLoading(true);
        try {
            const data = await usersApi.getAllRoles();
            setRoles(data);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de charger la liste des rôles.');
        } finally {
            setIsRolesLoading(false);
        }
    }, [canViewRoles]);

    useEffect(() => {
        if (!canViewUsers && !canViewRoles) {
            Promise.resolve().then(() => {
                setIsUsersLoading(false);
                setIsRolesLoading(false);
            });
            return;
        }

        const loadInitialData = async () => {
            const promises = [];
            if (canViewUsers) promises.push(fetchUsers(false));
            if (canViewRoles) promises.push(fetchRoles(false));
            await Promise.all(promises);
        };
        void loadInitialData();
    }, [fetchUsers, fetchRoles, canViewUsers, canViewRoles]);
    const handleCreateUser = async (userData: CreateUserDto) => {
        setIsCreateSaving(true);
        setError(null);
        try {
            const newUser = await usersApi.createUser(userData);
            setUsers(prev => [...prev, newUser]);
            setIsCreateUserOpen(false);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de créer l\'utilisateur.');
        } finally {
            setIsCreateSaving(false);
        }
    };

    const handleEditUser = async (updatedData: { firstName: string, lastName: string, email: string, roles: string[], isActive: boolean, lockoutEnd: string | null }) => {
        if (!editingUser) return;
        setIsUserSaving(true);
        setError(null);

        try {
            if (editingUser.firstName !== updatedData.firstName ||
                editingUser.lastName !== updatedData.lastName ||
                editingUser.email !== updatedData.email) {
                await usersApi.updateUser(editingUser.id, {
                    firstName: updatedData.firstName,
                    lastName: updatedData.lastName,
                    email: updatedData.email
                });
            }

            const rolesChanged =
                editingUser.roles.length !== updatedData.roles.length ||
                !editingUser.roles.every(r => updatedData.roles.includes(r));

            if (rolesChanged) {
                await usersApi.updateUserRoles(editingUser.id, { roles: updatedData.roles });
            }

            if (editingUser.isActive !== updatedData.isActive) {
                await usersApi.updateUserStatus(editingUser.id, { isActive: updatedData.isActive });
            }

            if (editingUser.lockoutEnd !== updatedData.lockoutEnd) {
                await usersApi.setUserTimeout(editingUser.id, { lockoutEnd: updatedData.lockoutEnd });
            }

            setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...updatedData } : u));
            setEditingUser(null);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Échec de la mise à jour de l\'utilisateur. Certaines modifications peuvent ne pas avoir été enregistrées (ex: rétrogradation du dernier administrateur).');
        } finally {
            setIsUserSaving(false);
        }
    };

    const handleDeleteUser = async (id: string) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.")) return;

        setIsUserSaving(true);
        setError(null);
        try {
            await usersApi.deleteUser(id);
            setUsers(prev => prev.filter(u => u.id !== id));
            setEditingUser(null);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de supprimer l\'utilisateur.');
        } finally {
            setIsUserSaving(false);
        }
    };

    const handleCreateRole = async (name: string) => {
        setIsCreateSaving(true);
        setError(null);
        try {
            const newRole = await usersApi.createRole({ name });
            setRoles(prev => [...prev, newRole]);
            setIsCreateRoleOpen(false);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de créer le rôle.');
        } finally {
            setIsCreateSaving(false);
        }
    };

    const handleDeleteRole = async (id: string) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce rôle ?")) return;
        try {
            await usersApi.deleteRole(id);
            setRoles(prev => prev.filter(r => r.id !== id));
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de supprimer le rôle.');
        }
    };

    const saveUserTimeout = async (lockoutEnd: string | null) => {
        if (!timeoutUser) return;
        setIsTimeoutSaving(true);
        try {
            await usersApi.setUserTimeout(timeoutUser.id, { lockoutEnd });
            setUsers(prev => prev.map(u => u.id === timeoutUser.id ? {
                ...u,
                lockoutEnd
            } : u));
            setTimeoutUser(null);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de mettre à jour le délai d\'expiration.');
        } finally {
            setIsTimeoutSaving(false);
        }
    };

    const toggleUserStatus = async (user: UserDto) => {
        try {
            const newStatus = !user.isActive;
            await usersApi.updateUserStatus(user.id, { isActive: newStatus });
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: newStatus } : u));
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de modifier le statut de l\'utilisateur.');
        }
    };

    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            const searchLower = userSearch.toLowerCase();
            return user.firstName.toLowerCase().includes(searchLower) ||
                user.lastName.toLowerCase().includes(searchLower) ||
                user.email.toLowerCase().includes(searchLower);
        });
    }, [users, userSearch]);

    const filteredRoles = useMemo(() => {
        return roles.filter(role => role.name.toLowerCase().includes(roleSearch.toLowerCase()));
    }, [roles, roleSearch]);

    const content = (
        <div className="space-y-6">
            {error && (
                <div className="mb-6 p-4 text-sm text-destructive bg-destructive/10 rounded-xl border border-destructive/20 flex items-start gap-3 animate-slide-up">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
                    <span>{error}</span>
                </div>
            )}

            <div className="bg-surface-raised border border-border-subtle rounded-2xl shadow-lg overflow-hidden animate-slide-up" style={{ animationDelay: '0.05s' }}>
                    <div className="flex flex-wrap border-b border-border-subtle bg-surface-sunken/30">
                        {canViewUsers && (
                            <button
                                className={`relative flex-1 py-4 px-2 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'users' ? 'text-primary' : 'text-muted-foreground hover:text-text-body'}`}
                                onClick={() => setActiveTab('users')}
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                                    Users
                                </span>
                                {activeTab === 'users' && (
                                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary shadow-glow" />
                                )}
                            </button>
                        )}
                        {canViewRoles && (
                            <button
                                className={`relative flex-1 py-4 px-2 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'roles' ? 'text-primary' : 'text-muted-foreground hover:text-text-body'}`}
                                onClick={() => setActiveTab('roles')}
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                    Roles
                                </span>
                                {activeTab === 'roles' && (
                                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary shadow-glow" />
                                )}
                            </button>
                        )}
                    </div>

                    <div className="p-0">
                        {activeTab === 'users' && canViewUsers && (
                            <UserTable
                                users={filteredUsers}
                                isLoading={isUsersLoading}
                                searchTerm={userSearch}
                                onSearchChange={setUserSearch}
                                dateFilter={userDateFilter}
                                onDateFilterChange={setUserDateFilter}
                                page={userPage}
                                totalPages={Math.ceil(filteredUsers.length / 10) || 1}
                                onPageChange={setUserPage}
                                onCreateUser={() => setIsCreateUserOpen(true)}
                                onEditUser={setEditingUser}
                                onToggleStatus={toggleUserStatus}
                                onTimeout={setTimeoutUser}
                            />
                        )}

                        {activeTab === 'roles' && canViewRoles && (
                            <RoleManagementTable
                                roles={filteredRoles}
                                isLoading={isRolesLoading}
                                searchTerm={roleSearch}
                                onSearchChange={setRoleSearch}
                                onOpenCreateModal={() => setIsCreateRoleOpen(true)}
                                onDeleteRole={handleDeleteRole}
                                onEditRole={(role) => setPermissionEditRole(role)}
                            />
                        )}
                    </div>
                </div>

                <UserCreateModal
                    isOpen={isCreateUserOpen}
                    isSaving={isCreateSaving}
                    onClose={() => setIsCreateUserOpen(false)}
                    onSave={(data: unknown) => handleCreateUser(data as CreateUserDto)}
                />

                <RoleCreateModal
                    isOpen={isCreateRoleOpen}
                    isSaving={isCreateSaving}
                    onClose={() => setIsCreateRoleOpen(false)}
                    onSave={handleCreateRole}
                />

                <UserEditModal
                    user={editingUser}
                    availableRoles={roles.map(r => r.name)}
                    isSaving={isUserSaving}
                    onClose={() => setEditingUser(null)}
                    onSave={handleEditUser}
                    onDelete={handleDeleteUser}
                />

                <UserTimeoutModal
                    user={timeoutUser}
                    isSaving={isTimeoutSaving}
                    onClose={() => setTimeoutUser(null)}
                    onSave={saveUserTimeout}
                />

                <RolePermissionEditModal
                    role={permissionEditRole}
                    onClose={() => setPermissionEditRole(null)}
                    onSaveSuccess={() => {
                        setPermissionEditRole(null);
                        setError(null);
                        void fetchRoles(false);
                    }}
                />
        </div>
    );

    if (embedded) {
        return content;
    }

    return (
        <PermissionGuard requiredPermission="Permissions.Users.View">
            <SeoHelmet meta={seoConfig.userManagement()} />
            <div className="min-h-screen pt-32 pb-24 sm:pb-32 px-6 md:px-16 max-w-[1600px] mx-auto">
                <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4 animate-slide-up">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 rounded-lg bg-[#e0ddd5] text-primary">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                            </div>
                            <span className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">Administration Plateforme</span>
                        </div>
                        <h1 className="text-4xl font-heading font-bold text-text-heading tracking-tight">Gestion des Utilisateurs</h1>
                        <p className="text-text-body mt-2 max-w-lg">Gérez les comptes utilisateurs, les rôles et les permissions d'accès.</p>
                    </div>
                </div>
                {content}
            </div>
        </PermissionGuard>
    );
}