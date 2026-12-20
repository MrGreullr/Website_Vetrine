import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { AxiosError } from 'axios';
import {
    Users,
    ShieldCheck,
    UserPlus,
    Plus,
    AlertCircle,
    CheckCircle2,
    Monitor,
    KeyRound
} from 'lucide-react';
import { usersApi } from '@/features/users/API/UserAPI';
import type { UserDto, RoleDto, CreateUserDto } from '@/types/UserTypes';
import { AdminUserDirectoryTable } from './Components/AdminUserDirectoryTable';
import UserEditModal from '@/Pages/Users/components/EditUserModel';
import UserTimeoutModal from '@/Pages/Users/components/UserTimeoutModal';
import UserCreateModal from '@/Pages/Users/components/UserCreateModal';
import RoleCreateModal from '@/Pages/Users/components/RoleCreateModal';
import { RolePermissionMatrix } from './Components/RolePermissionMatrix';
import { TenantSessionsTab } from './Components/TenantSessionsTab';
import { HardwareKeysTab } from './Components/HardwareKeysTab';

export const AdminUserManagementPage: React.FC = () => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'directory' | 'matrix' | 'sessions' | 'hardwareKeys'>('directory');
    const [users, setUsers] = useState<UserDto[]>([]);
    const [roles, setRoles] = useState<RoleDto[]>([]);
    const [isUsersLoading, setIsUsersLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Filters & Pagination for Users Directory
    const [userSearch, setUserSearch] = useState('');
    const [userDateFilter, setUserDateFilter] = useState('all');
    const [userPage, setUserPage] = useState(1);

    // Modals
    const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
    const [isCreateRoleOpen, setIsCreateRoleOpen] = useState(false);
    const [isCreateSaving, setIsCreateSaving] = useState(false);

    const [editingUser, setEditingUser] = useState<UserDto | null>(null);
    const [isUserSaving, setIsUserSaving] = useState(false);

    const [timeoutUser, setTimeoutUser] = useState<UserDto | null>(null);
    const [isTimeoutSaving, setIsTimeoutSaving] = useState(false);

    // Auto-dismiss messages
    useEffect(() => {
        if (!successMessage) return;
        const t = setTimeout(() => setSuccessMessage(null), 4000);
        return () => clearTimeout(t);
    }, [successMessage]);

    // Fetch data
    const fetchUsers = useCallback(async (showLoading = false) => {
        if (showLoading) setIsUsersLoading(true);
        try {
            const data = await usersApi.getAllUsers();
            setUsers(data);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de charger les utilisateurs.');
        } finally {
            setIsUsersLoading(false);
        }
    }, []);

    const fetchRoles = useCallback(async () => {
        try {
            const data = await usersApi.getAllRoles();
            setRoles(data);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de charger les rôles.');
        }
    }, []);

    useEffect(() => {
        fetchUsers(true);
        fetchRoles();
    }, [fetchUsers, fetchRoles]);

    // Handlers for user actions
    const handleCreateUser = async (userData: unknown) => {
        const createData = userData as CreateUserDto;
        setIsCreateSaving(true);
        setError(null);
        try {
            const newUser = await usersApi.createUser(createData);
            setUsers(prev => [...prev, newUser]);
            setIsCreateUserOpen(false);
            setSuccessMessage(`Utilisateur "${newUser.firstName} ${newUser.lastName}" créé avec succès.`);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Erreur lors de la création de l’utilisateur.');
        } finally {
            setIsCreateSaving(false);
        }
    };

    const handleEditUser = async (updatedData: { firstName: string; lastName: string; email: string; roles: string[]; isActive: boolean; lockoutEnd: string | null }) => {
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
            setSuccessMessage(`Profil de "${editingUser.firstName} ${editingUser.lastName}" mis à jour avec succès.`);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Erreur lors de la mise à jour.');
        } finally {
            setIsUserSaving(false);
        }
    };

    const handleDeleteUser = async (id: string) => {
        if (!window.confirm('Êtes-vous sûr de vouloir supprimer définitivement cet utilisateur ?')) return;

        setIsUserSaving(true);
        setError(null);
        try {
            await usersApi.deleteUser(id);
            setUsers(prev => prev.filter(u => u.id !== id));
            setEditingUser(null);
            setSuccessMessage('Utilisateur supprimé avec succès.');
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de supprimer cet utilisateur.');
        } finally {
            setIsUserSaving(false);
        }
    };

    const handleTimeoutUser = async (lockoutEnd: string | null) => {
        if (!timeoutUser) return;
        setIsTimeoutSaving(true);
        setError(null);
        try {
            await usersApi.setUserTimeout(timeoutUser.id, { lockoutEnd });
            setUsers(prev => prev.map(u => u.id === timeoutUser.id ? { ...u, lockoutEnd } : u));
            setTimeoutUser(null);
            setSuccessMessage(`Délai de suspension configuré pour "${timeoutUser.firstName} ${timeoutUser.lastName}".`);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Échec de la configuration du timeout.');
        } finally {
            setIsTimeoutSaving(false);
        }
    };

    const handleCreateRole = async (name: string) => {
        setIsCreateSaving(true);
        setError(null);
        try {
            const newRole = await usersApi.createRole({ name });
            setRoles(prev => [...prev, newRole]);
            setIsCreateRoleOpen(false);
            setSuccessMessage(`Rôle "${newRole.name}" créé avec succès.`);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Erreur lors de la création du rôle.');
        } finally {
            setIsCreateSaving(false);
        }
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-serif font-bold text-text-heading flex items-center gap-3">
                        <span className="p-2.5 rounded-2xl bg-secondary/10 text-secondary border border-secondary/20">
                            <ShieldCheck className="w-6 h-6" />
                        </span>
                        {t('accessControl.title')}
                    </h1>
                    <p className="text-sm text-text-caption mt-1">
                        {t('accessControl.subtitle')}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {activeTab === 'directory' && (
                        <button
                            type="button"
                            onClick={() => setIsCreateUserOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider bg-secondary text-surface hover:bg-secondary/90 transition-all shadow-md shadow-secondary/15 cursor-pointer"
                        >
                            <UserPlus className="w-4 h-4" />
                            {t('accessControl.users.newUserBtn')}
                        </button>
                    )}
                    {activeTab === 'matrix' && (
                        <button
                            type="button"
                            onClick={() => setIsCreateRoleOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider bg-secondary text-surface hover:bg-secondary/90 transition-all shadow-md shadow-secondary/15 cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            {t('accessControl.roles.newRoleBtn')}
                        </button>
                    )}
                </div>
            </div>

            {/* Governance KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-surface-raised border border-border-subtle">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-text-caption">{t('accessControl.kpis.totalUsers')}</div>
                    <div className="text-2xl font-heading font-bold text-text-heading mt-1">{users.length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-surface-raised border border-border-subtle">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{t('accessControl.kpis.activeUsers')}</div>
                    <div className="text-2xl font-heading font-bold text-emerald-700 dark:text-emerald-300 mt-1">{users.filter(u => u.isActive).length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-surface-raised border border-border-subtle">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">{t('accessControl.kpis.mfaProtected')}</div>
                    <div className="text-2xl font-heading font-bold text-text-heading mt-1">{users.filter(u => u.twoFactorEnabled || u.hardwareTokenBound).length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-surface-raised border border-border-subtle">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-text-caption">{t('accessControl.kpis.definedRoles')}</div>
                    <div className="text-2xl font-heading font-bold text-text-heading mt-1">{roles.length}</div>
                </div>
            </div>

            {/* Error & Success Feedback */}
            {error && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-sm text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}
            {successMessage && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-sm text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>{successMessage}</span>
                </div>
            )}

            {/* 4-Tab Governance Navigation */}
            <div className="flex flex-wrap items-center gap-2 border-b border-border/30 pb-3">
                <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'directory'
                            ? 'bg-secondary text-surface shadow-md'
                            : 'text-text-caption hover:text-text-heading hover:bg-surface'
                    }`}
                >
                    <Users className="w-4 h-4" />
                    <span>{t('accessControl.tabs.users')}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        activeTab === 'directory' ? 'bg-surface text-secondary' : 'bg-secondary/15 text-secondary'
                    }`}>
                        {users.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('matrix')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'matrix'
                            ? 'bg-secondary text-surface shadow-md'
                            : 'text-text-caption hover:text-text-heading hover:bg-surface'
                    }`}
                >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t('accessControl.tabs.roles')}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        activeTab === 'matrix' ? 'bg-surface text-secondary' : 'bg-secondary/15 text-secondary'
                    }`}>
                        {roles.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('sessions')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'sessions'
                            ? 'bg-secondary text-surface shadow-md'
                            : 'text-text-caption hover:text-text-heading hover:bg-surface'
                    }`}
                >
                    <Monitor className="w-4 h-4" />
                    <span>{t('accessControl.tabs.sessions')}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('hardwareKeys')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'hardwareKeys'
                            ? 'bg-secondary text-surface shadow-md'
                            : 'text-text-caption hover:text-text-heading hover:bg-surface'
                    }`}
                >
                    <KeyRound className="w-4 h-4" />
                    <span>{t('accessControl.tabs.hardwareKeys')}</span>
                </button>
            </div>

            {/* Tab 1: Directory */}
            {activeTab === 'directory' && (
                <div className="space-y-4 animate-fade-in">
                    <AdminUserDirectoryTable
                        users={users}
                        isLoading={isUsersLoading}
                        searchTerm={userSearch}
                        onSearchChange={setUserSearch}
                        dateFilter={userDateFilter}
                        onDateFilterChange={setUserDateFilter}
                        page={userPage}
                        totalPages={Math.ceil(users.length / 10) || 1}
                        onPageChange={setUserPage}
                        onCreateUser={() => setIsCreateUserOpen(true)}
                        onEditUser={(u: UserDto) => setEditingUser(u)}
                        onToggleStatus={async (u: UserDto) => {
                            try {
                                await usersApi.updateUserStatus(u.id, { isActive: !u.isActive });
                                setUsers(prev => prev.map(x => x.id === u.id ? { ...x, isActive: !x.isActive } : x));
                            } catch {
                                setError("Impossible de modifier le statut de l'utilisateur.");
                            }
                        }}
                        onTimeout={(u: UserDto) => setTimeoutUser(u)}
                    />
                </div>
            )}

            {/* Tab 2: Interactive Role Permission Matrix */}
            {activeTab === 'matrix' && (
                <div className="bg-surface-raised border border-border/40 rounded-2xl p-6 shadow-sm">
                    <RolePermissionMatrix
                        roles={roles}
                        onRolesChanged={() => fetchRoles()}
                    />
                </div>
            )}

            {/* Tab 3: Tenant Active Sessions */}
            {activeTab === 'sessions' && (
                <TenantSessionsTab
                    onNotify={(msg) => setSuccessMessage(msg)}
                    onError={(msg) => setError(msg)}
                />
            )}

            {/* Tab 4: Hardware Security Keys */}
            {activeTab === 'hardwareKeys' && (
                <HardwareKeysTab
                    onNotify={(msg) => setSuccessMessage(msg)}
                    onError={(msg) => setError(msg)}
                />
            )}

            {/* User Modals */}
            <UserCreateModal
                isOpen={isCreateUserOpen}
                isSaving={isCreateSaving}
                onClose={() => setIsCreateUserOpen(false)}
                onSave={handleCreateUser}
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
                onSave={handleTimeoutUser}
            />

            <RoleCreateModal
                isOpen={isCreateRoleOpen}
                isSaving={isCreateSaving}
                onClose={() => setIsCreateRoleOpen(false)}
                onSave={handleCreateRole}
            />
        </div>
    );
};

export default AdminUserManagementPage;
