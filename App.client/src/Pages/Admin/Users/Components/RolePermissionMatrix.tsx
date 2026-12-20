import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ShieldCheck,
    Check,
    RefreshCw,
    AlertCircle,
    CheckSquare,
    Square,
    Save,
    RotateCcw,
    Lock,
    KeyRound
} from 'lucide-react';
import { usersApi } from '@/features/users/API/UserAPI';
import type { RoleDto } from '@/types/UserTypes';

interface RolePermissionMatrixProps {
    roles: RoleDto[];
    onRolesChanged?: () => void;
}

const DOMAIN_ICONS: Record<string, string> = {
    VisitorSubmissions: '📈',
    Catalog: '📦',
    Media: '🖼️',
    Settings: '🌐',
    Users: '👥',
    Roles: '🛡️',
    Audits: '📜'
};

export const RolePermissionMatrix: React.FC<RolePermissionMatrixProps> = ({
    roles,
    onRolesChanged
}) => {
    const { t } = useTranslation();

    const formatPermissionLabel = (perm: string): string => {
        const parts = perm.split('.');
        const action = parts[parts.length - 1];
        return t(`accessControl.roles.actions.${action}`, action);
    };
    const [selectedRole, setSelectedRole] = useState<RoleDto | null>(roles[0] || null);
    const [availablePermissions, setAvailablePermissions] = useState<Record<string, string[]>>({});
    const [assignedPermissions, setAssignedPermissions] = useState<string[]>([]);
    const [initialAssignedPermissions, setInitialAssignedPermissions] = useState<string[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    // Sync selectedRole if roles change
    useEffect(() => {
        if (!selectedRole && roles.length > 0) {
            setSelectedRole(roles[0]);
        }
    }, [roles, selectedRole]);

    // Load available permissions dictionary
    useEffect(() => {
        let mounted = true;
        const loadAvailable = async () => {
            try {
                const perms = await usersApi.getAllAvailablePermissions();
                if (mounted) setAvailablePermissions(perms);
            } catch (err) {
                console.error('Failed to load available permissions:', err);
            }
        };
        loadAvailable();
        return () => { mounted = false; };
    }, []);

    // Load permissions for selected role
    const loadRolePermissions = useCallback(async (roleId: string) => {
        setIsLoading(true);
        setFeedback(null);
        try {
            const res = await usersApi.getRolePermissions(roleId);
            setAssignedPermissions(res.permissions || []);
            setInitialAssignedPermissions(res.permissions || []);
        } catch (err) {
            console.error('Failed to load role permissions:', err);
            setFeedback({ type: 'error', message: t('accessControl.roles.loadError', 'Unable to load permissions for this role.') });
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (selectedRole) {
            loadRolePermissions(selectedRole.id);
        }
    }, [selectedRole, loadRolePermissions]);

    // Detect dirty changes
    const isDirty = useMemo(() => {
        if (assignedPermissions.length !== initialAssignedPermissions.length) return true;
        const setA = new Set(assignedPermissions);
        return initialAssignedPermissions.some(p => !setA.has(p));
    }, [assignedPermissions, initialAssignedPermissions]);

    const handleTogglePermission = (perm: string) => {
        setAssignedPermissions(prev =>
            prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
        );
    };

    const handleToggleDomainAll = (domainPerms: string[]) => {
        const allSelected = domainPerms.every(p => assignedPermissions.includes(p));
        if (allSelected) {
            // Remove all
            setAssignedPermissions(prev => prev.filter(p => !domainPerms.includes(p)));
        } else {
            // Add missing
            const toAdd = domainPerms.filter(p => !assignedPermissions.includes(p));
            setAssignedPermissions(prev => [...prev, ...toAdd]);
        }
    };

    const handleReset = () => {
        setAssignedPermissions([...initialAssignedPermissions]);
        setFeedback(null);
    };

    const handleSave = async () => {
        if (!selectedRole) return;
        setIsSaving(true);
        setFeedback(null);
        try {
            await usersApi.updateRolePermissions(selectedRole.id, {
                permissions: assignedPermissions
            });
            setInitialAssignedPermissions([...assignedPermissions]);
            setFeedback({
                type: 'success',
                message: t('accessControl.roles.saveSuccess', {
                    role: selectedRole.name,
                    defaultValue: `Permissions for role "${selectedRole.name}" updated successfully.`
                })
            });
            onRolesChanged?.();
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
                || t('accessControl.roles.saveError', 'Error while saving permissions.');
            setFeedback({ type: 'error', message: msg });
        } finally {
            setIsSaving(false);
        }
    };

    const isAdminRole = selectedRole?.name === 'Admin';

    return (
        <div className="space-y-6">
            {/* Role Selector Tabs */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-surface border border-border/40">
                {roles.map(role => {
                    const isSelected = selectedRole?.id === role.id;
                    return (
                        <button
                            key={role.id}
                            type="button"
                            onClick={() => {
                                if (isDirty && !window.confirm(t('accessControl.roles.unsavedConfirm', 'You have unsaved changes. Switch role without saving?'))) {
                                    return;
                                }
                                setSelectedRole(role);
                            }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                                isSelected
                                    ? 'bg-secondary text-surface shadow-md'
                                    : 'text-text-caption hover:text-text-heading hover:bg-surface-raised'
                            }`}
                        >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{role.name}</span>
                            {role.name === 'Admin' && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-black/20 text-white font-mono uppercase">
                                    Root
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Dirty Save Bar */}
            {isDirty && (
                <div className="p-4 rounded-xl bg-secondary/15 border border-secondary/40 flex items-center justify-between gap-4 animate-fadeIn">
                    <div className="flex items-center gap-2 text-xs text-text-heading font-medium">
                        <KeyRound className="w-4 h-4 text-secondary shrink-0" />
                        <span>{t('accessControl.roles.pendingChanges', 'Pending changes for role')} <strong>{selectedRole?.name}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleReset}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-text-caption hover:text-text-heading transition-colors"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-secondary text-surface font-semibold text-xs uppercase tracking-wider hover:bg-secondary/90 transition-all shadow-md"
                        >
                            {isSaving ? (
                                <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    {t('common.saving', 'Saving...')}
                                </>
                            ) : (
                                <>
                                    <Save className="w-3.5 h-3.5" />
                                    {t('common.save', 'Save')}
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {feedback && (
                <div className={`p-4 rounded-xl flex items-center gap-3 text-xs ${
                    feedback.type === 'success' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                    {feedback.type === 'success' ? (
                        <Check className="w-4 h-4 shrink-0" />
                    ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.message}</span>
                </div>
            )}

            {isAdminRole && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3 text-xs text-amber-400">
                    <Lock className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>{t('accessControl.roles.adminRootNotice', 'The Admin role holds full root privileges across all system modules by default.')}</span>
                </div>
            )}

            {/* Matrix Domains Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
                    <div className="h-44 bg-surface rounded-xl" />
                    <div className="h-44 bg-surface rounded-xl" />
                    <div className="h-44 bg-surface rounded-xl" />
                    <div className="h-44 bg-surface rounded-xl" />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {Object.entries(availablePermissions).map(([domain, perms]) => {
                        const domainLabel = t(`accessControl.roles.domains.${domain}.label`, domain);
                        const meta = {
                            label: domainLabel,
                            desc: t(`accessControl.roles.domains.${domain}.desc`, { defaultValue: t('accessControl.roles.modulePerms', { module: domainLabel, defaultValue: `${domainLabel} Module Permissions` }) }),
                            icon: DOMAIN_ICONS[domain] || '📁'
                        };
                        const allSelected = perms.every(p => assignedPermissions.includes(p));
                        const someSelected = perms.some(p => assignedPermissions.includes(p));

                        return (
                            <div
                                key={domain}
                                className="bg-surface-raised border border-border/40 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-secondary/30 transition-all"
                            >
                                <div>
                                    {/* Domain Header */}
                                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/30">
                                        <div className="flex items-center gap-2.5">
                                            <span className="text-lg">{meta.icon}</span>
                                            <div>
                                                <h4 className="font-serif font-bold text-sm text-text-heading">
                                                    {meta.label}
                                                </h4>
                                                <p className="text-[11px] text-text-caption">
                                                    {meta.desc}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleToggleDomainAll(perms)}
                                            className="text-[11px] font-semibold text-secondary hover:underline underline-offset-4 flex items-center gap-1 shrink-0"
                                        >
                                            {allSelected ? (
                                                <>
                                                    <CheckSquare className="w-3 h-3" />
                                                    {t('accessControl.roles.revokeAll', 'Revoke All')}
                                                </>
                                            ) : (
                                                <>
                                                    <Square className="w-3 h-3" />
                                                    {t('accessControl.roles.grantAll', 'Grant All')}
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    {/* Domain Permissions Checklist */}
                                    <div className="space-y-2 pt-1">
                                        {perms.map(perm => {
                                            const isChecked = assignedPermissions.includes(perm);
                                            return (
                                                <label
                                                    key={perm}
                                                    className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer text-xs ${
                                                        isChecked
                                                            ? 'bg-secondary/10 border-secondary/40 text-text-heading font-medium'
                                                            : 'bg-surface/50 border-border/30 text-text-caption hover:bg-surface hover:text-text-heading'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() => handleTogglePermission(perm)}
                                                            className="rounded text-secondary focus:ring-secondary/40 h-3.5 w-3.5 accent-secondary"
                                                        />
                                                        <span>{formatPermissionLabel(perm)}</span>
                                                    </span>
                                                    <span className="text-[10px] font-mono opacity-50">
                                                        {perm.split('.').pop()}
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-border/20 text-[10px] text-text-caption flex items-center justify-between">
                                    <span>
                                        {t('accessControl.roles.grantedCount', {
                                            granted: perms.filter(p => assignedPermissions.includes(p)).length,
                                            total: perms.length,
                                            defaultValue: `${perms.filter(p => assignedPermissions.includes(p)).length} / ${perms.length} granted`
                                        })}
                                    </span>
                                    <span className="font-mono text-secondary">
                                        {allSelected
                                            ? t('accessControl.roles.fullAccessBadge', 'Full Access')
                                            : someSelected
                                                ? t('accessControl.roles.partialAccessBadge', 'Partial Access')
                                                : t('accessControl.roles.noAccessBadge', 'No Access')}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default RolePermissionMatrix;
