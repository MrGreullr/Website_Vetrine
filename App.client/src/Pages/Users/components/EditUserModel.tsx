import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { UserDto } from '@/types/UserTypes';
import { usersApi } from '@/features/users/API/UserAPI';
import { formatLocalizedDateTime } from '@/utils/formatDate';

interface UserEditModalProps {
    user: UserDto | null;
    availableRoles: string[];
    isSaving: boolean;
    onClose: () => void;
    onSave: (data: { firstName: string, lastName: string, email: string, roles: string[], isActive: boolean, lockoutEnd: string | null }) => Promise<void>;
    onDelete?: (id: string) => Promise<void>;
}

export default function UserEditModal({ user, availableRoles, isSaving, onClose, onSave, onDelete }: UserEditModalProps) {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        roles: [] as string[],
        isActive: true,
        lockoutEnd: null as string | null
    });

    const [loadedRoles, setLoadedRoles] = useState<string[]>([]);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (availableRoles.length > 0) {
            Promise.resolve().then(() => {
                setLoadedRoles(availableRoles);
            });
        } else if (user) {
            usersApi.getAllRoles()
                .then(data => setLoadedRoles(data.map(r => r.name)))
                .catch(err => console.error("Failed to dynamically load roles:", err));
        }
    }, [availableRoles, user]);

    useEffect(() => {
        if (user) {
            Promise.resolve().then(() => {
                setFormData({
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    roles: [...user.roles],
                    isActive: user.isActive,
                    lockoutEnd: user.lockoutEnd || null
                });
            });
        }
    }, [user]);

    if (!user) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRoleToggle = (role: string) => {
        setFormData(prev => ({
            ...prev,
            roles: prev.roles.includes(role)
                ? prev.roles.filter(r => r !== role)
                : [...prev.roles, role]
        }));
    };

    const handleToggleBan = () => {
        setFormData(prev => ({ ...prev, isActive: !prev.isActive }));
    };

    const handleClearTimeout = () => {
        setFormData(prev => ({ ...prev, lockoutEnd: null }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await onSave(formData);
    };

    const handleDelete = async () => {
        if (window.confirm(`Are you absolutely sure you want to delete ${user.firstName} ${user.lastName}? This action cannot be undone.`)) {
            if (onDelete) {
                setIsDeleting(true);
                try {
                    await onDelete(user.id);
                    onClose();
                } finally {
                    setIsDeleting(false);
                }
            }
        }
    };

    const isCurrentlyLockedOut = formData.lockoutEnd && new Date(formData.lockoutEnd) > new Date();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-surface-floating border border-border-subtle w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-modal-in flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-border-subtle bg-surface-raised/50">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-1.5 rounded-md bg-[#e0ddd5] text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
                        </div>
                        <h3 className="text-xl font-heading font-bold text-text-heading">{t('accessControl.editModal.title', 'Edit User')}</h3>
                    </div>
                    <p className="text-sm text-text-caption mt-1">
                        {t('accessControl.editModal.subtitle', {
                            name: `${user.firstName} ${user.lastName}`,
                            defaultValue: `Update profile details, security status, and role assignments for ${user.firstName} ${user.lastName}.`
                        })}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
                    <div className="p-6 space-y-8 overflow-y-auto flex-1">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-text-caption mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                <h4 className="text-[11px] font-bold uppercase tracking-[0.15em]">{t('accessControl.editModal.detailsSection', 'User Details')}</h4>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wide">{t('auth.firstName', 'First Name')}</label>
                                    <input
                                        type="text"
                                        name="firstName"
                                        required
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        className="flex h-10 w-full rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-semibold text-text-caption uppercase tracking-wide">{t('auth.lastName', 'Last Name')}</label>
                                    <input
                                        type="text"
                                        name="lastName"
                                        required
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        className="flex h-10 w-full rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-text-caption uppercase tracking-wide">{t('auth.email', 'Email Address')}</label>
                                <input
                                    type="email"
                                    name="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="flex h-10 w-full rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-text-caption mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                <h4 className="text-[11px] font-bold uppercase tracking-[0.15em]">{t('accessControl.editModal.securitySection', 'Security & Status')}</h4>
                            </div>
                            <div className="flex flex-col gap-4 p-5 rounded-xl border border-border-subtle bg-surface">

                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-semibold text-text-heading">{t('accessControl.editModal.accountStatus', 'Account Status')}</div>
                                        <div className="text-xs text-text-caption mt-0.5">
                                            {formData.isActive ? t('accessControl.editModal.activeDesc', 'User is active and allowed to log in.') : t('accessControl.editModal.suspendedDesc', 'User is permanently banned.')}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleToggleBan}
                                        className={`px-4 py-2 text-xs font-bold rounded-lg transition-all shadow-sm flex items-center gap-1.5 ${formData.isActive
                                            ? "bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/20"
                                            : "bg-success/10 text-success hover:bg-success/20 border border-success/20"
                                            }`}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                        {formData.isActive ? t('accessControl.editModal.banBtn', 'Ban User') : t('accessControl.editModal.unbanBtn', 'Unban User')}
                                    </button>
                                </div>

                                <div className="h-px bg-border-subtle" />

                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-semibold text-text-heading">{t('accessControl.editModal.timeoutStatus', 'Timeout Status')}</div>
                                        <div className="text-xs text-text-caption mt-0.5">
                                            {isCurrentlyLockedOut
                                                ? formatLocalizedDateTime(formData.lockoutEnd!)
                                                : t('accessControl.editModal.noTimeout', 'No active timeout restrictions.')}
                                        </div>
                                    </div>
                                    {isCurrentlyLockedOut && (
                                        <button
                                            type="button"
                                            onClick={handleClearTimeout}
                                            className="px-4 py-2 text-xs font-bold bg-surface-raised text-text-body hover:bg-state-active rounded-lg transition-colors border border-border-subtle flex items-center gap-1.5 shadow-sm"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 12" /><path d="M3 3v9h9" /></svg>
                                            {t('accessControl.editModal.clearTimeout', 'Clear Timeout')}
                                        </button>
                                    )}
                                </div>

                                {onDelete && (
                                    <>
                                        <div className="h-px bg-border-subtle" />
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm font-semibold text-text-heading">{t('accessControl.editModal.deleteSection', 'Delete Account')}</div>
                                                <div className="text-xs text-text-caption mt-0.5">{t('accessControl.editModal.deleteDesc', 'Permanently remove this user and their data.')}</div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleDelete}
                                                disabled={isDeleting || isSaving}
                                                className="px-4 py-2 text-xs font-bold bg-destructive text-white hover:bg-destructive/90 rounded-lg transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                                {isDeleting ? t('common.deleting', 'Deleting...') : t('accessControl.editModal.deleteBtn', 'Delete User')}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-text-caption mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
                                <h4 className="text-[11px] font-bold uppercase tracking-[0.15em]">{t('accessControl.editModal.roleAssignment', 'Role Assignment')}</h4>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {loadedRoles.length === 0 && <span className="text-xs text-muted-foreground col-span-full">{t('common.loading', 'Loading roles...')}</span>}
                                {loadedRoles.map(role => (
                                    <label key={role} className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${formData.roles.includes(role) ? 'bg-state-selected border-primary/30' : 'bg-surface border-border-subtle hover:border-border hover:bg-state-hover'}`}>
                                        <div className="relative flex items-center">
                                            <input
                                                type="checkbox"
                                                checked={formData.roles.includes(role)}
                                                onChange={() => handleRoleToggle(role)}
                                                className="peer sr-only"
                                            />
                                            <div className="w-4 h-4 rounded border border-border bg-surface-inset peer-checked:bg-primary peer-checked:border-primary transition-colors flex items-center justify-center">
                                                {formData.roles.includes(role) && (
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary-foreground"><path d="M20 6 9 17l-5-5" /></svg>
                                                )}
                                            </div>
                                        </div>
                                        <span className="text-sm font-medium text-text-heading">{role}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-surface-raised/50 border-t border-border-subtle flex justify-end gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle"
                        >
                            {t('accessControl.editModal.cancel', 'Cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider flex items-center gap-2 shadow-sm hover:shadow-md disabled:opacity-60"
                        >
                            {isSaving ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                                    {t('common.saving', 'Saving...')}
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                    {t('accessControl.editModal.save', 'Save Changes')}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}