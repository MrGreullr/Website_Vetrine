import React from 'react';
import { useTranslation } from 'react-i18next';
import { 
    Search, 
    UserPlus, 
    Shield, 
    Clock, 
    Edit2, 
    CheckCircle, 
    XCircle, 
    ChevronLeft, 
    ChevronRight,
    Loader2
} from 'lucide-react';
import type { UserDto } from '@/types/UserTypes';

interface AdminUserDirectoryTableProps {
    users: UserDto[];
    isLoading: boolean;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    dateFilter: string;
    onDateFilterChange: (filter: string) => void;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onCreateUser: () => void;
    onEditUser: (user: UserDto) => void;
    onToggleStatus: (user: UserDto) => void;
    onTimeout: (user: UserDto) => void;
}

export const AdminUserDirectoryTable: React.FC<AdminUserDirectoryTableProps> = ({
    users,
    isLoading,
    searchTerm,
    onSearchChange,
    dateFilter,
    onDateFilterChange,
    page,
    totalPages,
    onPageChange,
    onCreateUser,
    onEditUser,
    onToggleStatus,
    onTimeout
}) => {
    const { t } = useTranslation();
    const PAGE_SIZE = 10;
    const startIndex = (page - 1) * PAGE_SIZE;
    const paginatedUsers = users.slice(startIndex, startIndex + PAGE_SIZE);

    const getInitials = (firstName?: string, lastName?: string) => {
        const f = firstName?.trim().charAt(0) || '';
        const l = lastName?.trim().charAt(0) || '';
        return (f + l).toUpperCase() || 'U';
    };

    const isLockedOut = (lockoutEnd?: string | null) => {
        if (!lockoutEnd) return false;
        return new Date(lockoutEnd) > new Date();
    };

    return (
        <div className="space-y-4">
            {/* Filter and Action Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 bg-surface-card border border-border-subtle rounded-2xl shadow-2xs">
                <div className="flex flex-1 items-center gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-text-caption absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            placeholder={t('accessControl.users.searchPlaceholder', 'Search by name or email...')}
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="w-full h-10 pl-9 pr-4 rounded-xl text-xs sm:text-sm bg-background border border-border-subtle focus:outline-none focus:border-primary transition-colors text-text-heading placeholder:text-text-caption"
                        />
                    </div>

                    <select
                        value={dateFilter}
                        onChange={(e) => onDateFilterChange(e.target.value)}
                        className="h-10 px-3 rounded-xl text-xs sm:text-sm bg-background border border-border-subtle focus:outline-none focus:border-primary transition-colors text-text-heading cursor-pointer shrink-0"
                    >
                        <option value="all">{t('accessControl.users.allPeriods', 'All periods')}</option>
                        <option value="today">{t('accessControl.users.today', 'Today')}</option>
                        <option value="week">{t('accessControl.users.last7Days', 'Last 7 days')}</option>
                        <option value="month">{t('accessControl.users.last30Days', 'Last 30 days')}</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={onCreateUser}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-xs sm:text-sm hover:bg-primary-hover shadow-sm transition-all shrink-0"
                >
                    <UserPlus className="w-4 h-4" />
                    {t('adminPages.users.newMember', 'New Member')}
                </button>
            </div>

            {/* Users Table */}
            <div className="border border-border-subtle rounded-2xl overflow-hidden bg-surface-card shadow-2xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-surface-sunken/50 border-b border-border-subtle text-text-caption uppercase text-[10px] font-bold tracking-wider">
                            <tr>
                                <th className="px-5 py-3.5 font-heading">{t('accessControl.users.colMember', 'Member')}</th>
                                <th className="px-5 py-3.5 font-heading">{t('accessControl.users.colRoles', 'Assigned Roles')}</th>
                                <th className="px-5 py-3.5 font-heading">{t('accessControl.users.colAccountStatus', 'Account Status')}</th>
                                <th className="px-5 py-3.5 text-right font-heading">{t('accessControl.users.colActions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-16 text-center text-text-caption">
                                        <div className="flex flex-col items-center justify-center gap-3">
                                            <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                            <span className="text-xs">{t('common.loading', 'Loading directory...')}</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : paginatedUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-16 text-center text-text-caption">
                                        <p className="text-sm font-medium text-text-heading mb-1">{t('accessControl.users.noUsersTitle', 'No members found')}</p>
                                        <p className="text-xs">{t('accessControl.users.noUsersDesc', 'Modify your search criteria or add a new member.')}</p>
                                    </td>
                                </tr>
                            ) : (
                                paginatedUsers.map((user) => {
                                    const locked = isLockedOut(user.lockoutEnd);
                                    return (
                                        <tr key={user.id} className="hover:bg-surface-hover/50 transition-colors">
                                            {/* Member Avatar & Details */}
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                                                        {getInitials(user.firstName, user.lastName)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-text-heading truncate">
                                                            {user.firstName} {user.lastName}
                                                        </div>
                                                        <div className="text-[11px] text-text-caption truncate">
                                                            {user.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Roles */}
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-wrap gap-1.5 max-w-xs">
                                                    {user.roles && user.roles.length > 0 ? (
                                                        user.roles.map((r) => (
                                                            <span
                                                                key={r}
                                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                                                    r === 'Admin'
                                                                        ? 'bg-secondary/10 text-secondary border-secondary/30'
                                                                        : 'bg-surface-sunken text-text-body border-border-subtle'
                                                                }`}
                                                            >
                                                                <Shield className="w-2.5 h-2.5" />
                                                                {r}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-[11px] text-text-caption italic">{t('accessControl.users.noRole', 'No role')}</span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Account Status */}
                                            <td className="px-5 py-3.5">
                                                {locked ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" />
                                                        {t('accessControl.users.statusLocked', 'Locked')}
                                                    </span>
                                                ) : user.isActive ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        {t('accessControl.users.statusActive', 'Active')}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface-sunken text-text-caption border border-border-subtle">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                                                        {t('accessControl.users.statusSuspended', 'Suspended')}
                                                    </span>
                                                )}
                                            </td>

                                            {/* Action Buttons */}
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditUser(user)}
                                                        title={t('accessControl.users.editUserTooltip', 'Edit account and roles')}
                                                        className="p-1.5 rounded-lg border border-border-subtle bg-surface-raised hover:bg-surface-hover text-text-heading transition-colors"
                                                    >
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => onTimeout(user)}
                                                        title={t('accessControl.users.timeoutTooltip', 'Set temporary lockout')}
                                                        className="p-1.5 rounded-lg border border-border-subtle bg-surface-raised hover:bg-surface-hover text-amber-600 dark:text-amber-400 transition-colors"
                                                    >
                                                        <Clock className="w-3.5 h-3.5" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => onToggleStatus(user)}
                                                        title={user.isActive ? t('accessControl.users.suspendTooltip', 'Suspend access') : t('accessControl.users.reactivateTooltip', 'Reactivate account')}
                                                        className={`p-1.5 rounded-lg border border-border-subtle bg-surface-raised hover:bg-surface-hover transition-colors ${
                                                            user.isActive ? 'text-destructive' : 'text-emerald-600'
                                                        }`}
                                                    >
                                                        {user.isActive ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Table Footer with Pagination */}
                {!isLoading && users.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 border-t border-border-subtle bg-surface-sunken/30 text-xs text-text-caption">
                        <div>
                            {t('accessControl.users.showingRange', {
                                from: startIndex + 1,
                                to: Math.min(startIndex + PAGE_SIZE, users.length),
                                total: users.length,
                                defaultValue: `Showing ${startIndex + 1} to ${Math.min(startIndex + PAGE_SIZE, users.length)} of ${users.length} operators`
                            })}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => onPageChange(Math.max(1, page - 1))}
                                disabled={page <= 1}
                                className="p-1.5 rounded-lg border border-border-subtle bg-surface-raised hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-text-heading transition-colors"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2 font-medium text-text-heading">
                                {page} / {Math.max(1, totalPages)}
                            </span>
                            <button
                                type="button"
                                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                                disabled={page >= totalPages}
                                className="p-1.5 rounded-lg border border-border-subtle bg-surface-raised hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-text-heading transition-colors"
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
