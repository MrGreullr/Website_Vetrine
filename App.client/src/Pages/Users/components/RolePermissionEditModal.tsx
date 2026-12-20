import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { usersApi } from '@/features/users/API/UserAPI';
import type { RoleDto } from '@/types/UserTypes';
import type { AxiosError } from 'axios';

interface RolePermissionEditModalProps {
    role: RoleDto | null;
    onClose: () => void;
    onSaveSuccess: () => void;
}

export default function RolePermissionEditModal({ role, onClose, onSaveSuccess }: RolePermissionEditModalProps) {
    const { t } = useTranslation();
    const [availablePermissions, setAvailablePermissions] = useState<Record<string, string[]>>({});
    const [assignedPermissions, setAssignedPermissions] = useState<string[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadPermissionsData = useCallback(async (showLoading = false) => {
        if (!role) return;

        if (showLoading) setIsLoading(true);

        try {
            const [allPerms, rolePerms] = await Promise.all([
                usersApi.getAllAvailablePermissions(),
                usersApi.getRolePermissions(role.id)
            ]);

            setError(null);
            setAvailablePermissions(allPerms);
            setAssignedPermissions(rolePerms.permissions);
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de charger les permissions attribuées.');
        } finally {
            setIsLoading(false);
        }
    }, [role]);

    useEffect(() => {
        if (role) {
            const init = async () => {
                await loadPermissionsData(false);
            };
            void init();
        }
    }, [role, loadPermissionsData]);

    const handleCheckboxToggle = (permissionName: string) => {
        setAssignedPermissions(prev =>
            prev.includes(permissionName)
                ? prev.filter(p => p !== permissionName)
                : [...prev, permissionName]
        );
    };

    const handleSelectAllGroup = (permissions: string[]) => {
        const allSelected = permissions.every(p => assignedPermissions.includes(p));
        if (allSelected) {
            setAssignedPermissions(prev => prev.filter(p => !permissions.includes(p)));
        } else {
            setAssignedPermissions(prev => {
                const union = new Set([...prev, ...permissions]);
                return Array.from(union);
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!role) return;

        setIsSaving(true);
        setError(null);
        try {
            await usersApi.updateRolePermissions(role.id, { permissions: assignedPermissions });
            onSaveSuccess();
        } catch (err: unknown) {
            const axiosError = err as AxiosError<{ message: string }>;
            setError(axiosError.response?.data?.message || 'Impossible de mettre à jour les permissions.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!role) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-surface-floating border border-border-subtle w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden animate-modal-in flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-border-subtle bg-surface-raised/50 flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <div className="p-1.5 rounded-md bg-[#e0ddd5] text-primary">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                            </div>
                            <h3 className="text-xl font-heading font-bold text-text-heading">
                                {t('users.rolePermissionEditModal.title', { roleName: role.name })}
                            </h3>
                        </div>
                        <p className="text-sm text-text-caption mt-1">
                            {t('users.rolePermissionEditModal.subtitle')}
                        </p>
                    </div>
                    <button onClick={onClose} className="text-muted-foreground hover:text-text-heading transition-colors p-1 rounded-md hover:bg-state-hover">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                    </button>
                </div>

                {error && (
                    <div className="mx-6 mt-4 p-3 text-sm text-destructive bg-destructive/10 rounded-lg border border-destructive/20 flex items-start gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                        <span className="text-sm text-muted-foreground">Parsing system security registry...</span>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
                        <div className="p-6 overflow-y-auto space-y-6 flex-1">
                            {Object.entries(availablePermissions).map(([groupName, permissions]) => {
                                const allSelected = permissions.every(p => assignedPermissions.includes(p));
                                return (
                                    <div key={groupName} className="border border-border-subtle rounded-xl overflow-hidden bg-surface">
                                        <div className="bg-surface-sunken/30 px-4 py-3 border-b border-border-subtle flex justify-between items-center">
                                            <h4 className="font-heading font-bold text-xs text-text-heading uppercase tracking-[0.12em] flex items-center gap-2">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /></svg>
                                                {groupName}
                                            </h4>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectAllGroup(permissions)}
                                                className="text-[11px] font-bold text-primary hover:text-primary-hover hover:underline transition-colors"
                                            >
                                                {allSelected ? t('users.rolePermissionEditModal.deselectAll') : t('users.rolePermissionEditModal.selectAll')}
                                            </button>
                                        </div>
                                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {permissions.map(perm => {
                                                const label = perm.split('.').pop() || perm;
                                                const isChecked = assignedPermissions.includes(perm);
                                                return (
                                                    <label
                                                        key={perm}
                                                        className={`flex items-center gap-3 p-3.5 rounded-lg border transition-all cursor-pointer ${isChecked
                                                            ? 'bg-state-selected border-primary/30'
                                                            : 'bg-surface-raised border-border-subtle hover:border-border hover:bg-state-hover'
                                                            }`}
                                                    >
                                                        <div className="relative flex items-center">
                                                            <input
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                onChange={() => handleCheckboxToggle(perm)}
                                                                className="peer sr-only"
                                                            />
                                                            <div className="w-4 h-4 rounded border border-border bg-surface-inset peer-checked:bg-primary peer-checked:border-primary transition-colors flex items-center justify-center shrink-0">
                                                                {isChecked && (
                                                                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary-foreground"><path d="M20 6 9 17l-5-5" /></svg>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <span className="text-sm font-semibold text-text-heading truncate">{label}</span>
                                                            <span className="text-[10px] text-text-caption font-mono truncate">{perm}</span>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="p-6 bg-surface-raised/50 border-t border-border-subtle flex justify-end gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSaving}
                                className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle"
                            >
                                {t('users.rolePermissionEditModal.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider shadow-sm hover:shadow-md flex items-center gap-2 disabled:opacity-60"
                            >
                                {isSaving ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                                        {t('users.rolePermissionEditModal.saving')}
                                    </>
                                ) : (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                        {t('users.rolePermissionEditModal.savePermissions')}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}