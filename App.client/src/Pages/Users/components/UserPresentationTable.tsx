import type { UserDto } from '@/types/UserTypes';

interface UserTableProps {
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

export default function UserTable({
    users, isLoading, searchTerm, onSearchChange, dateFilter, onDateFilterChange,
    page, totalPages, onPageChange, onCreateUser, onEditUser, onToggleStatus, onTimeout
}: UserTableProps) {
    const PAGE_SIZE = 10;
    const startIndex = (page - 1) * PAGE_SIZE;
    const paginatedUsers = users.slice(startIndex, startIndex + PAGE_SIZE);

    return (
        <div className="space-y-5 p-6">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-surface p-4 rounded-xl border border-border-subtle shadow-sm">
                <div className="flex w-full sm:w-auto gap-3 flex-1">
                    <div className="relative w-full max-w-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                        <input
                            type="text"
                            placeholder="Search users by name or email..."
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="flex h-10 w-full rounded-lg border border-border bg-surface-inset pl-10 pr-4 py-2 text-sm text-text-body placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                        />
                    </div>
                    <select
                        value={dateFilter}
                        onChange={(e) => onDateFilterChange(e.target.value)}
                        className="flex h-10 rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent shadow-sm cursor-pointer"
                    >
                        <option value="all">All Time</option>
                        <option value="today">Created Today</option>
                        <option value="week">Past 7 Days</option>
                        <option value="month">Past 30 Days</option>
                    </select>
                </div>
                <button
                    onClick={onCreateUser}
                    className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider shadow-sm hover:shadow-md flex items-center gap-2 whitespace-nowrap"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
                    Create User
                </button>
            </div>

            <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface-raised shadow-sm">
                <table className="w-full text-sm text-left">
                    <thead className="bg-surface-sunken/40 text-text-caption uppercase text-[11px] font-bold tracking-wider border-b border-border-subtle">
                        <tr>
                            <th className="px-6 py-4 font-heading">User</th>
                            <th className="px-6 py-4 font-heading">Status</th>
                            <th className="px-6 py-4 font-heading">Roles</th>
                            <th className="px-6 py-4 text-right font-heading">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                        {isLoading ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-16 text-center text-muted-foreground">
                                    <div className="flex flex-col items-center justify-center gap-3">
                                        <svg className="animate-spin h-6 w-6 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <span className="text-sm">Loading users...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : users.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-16 text-center text-muted-foreground">
                                    <div className="flex flex-col items-center gap-3">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-border-strong"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                                        <span>No users match the current search or filter criteria.</span>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedUsers.map((user) => (
                                <tr key={user.id} className="hover:bg-state-hover transition-colors duration-150 group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-surface-sunken border border-border-subtle flex items-center justify-center text-xs font-bold text-text-caption shrink-0">
                                                {user.firstName[0]}{user.lastName[0]}
                                            </div>
                                            <div>
                                                <div className="font-semibold text-text-heading">{user.firstName} {user.lastName}</div>
                                                <div className="text-text-caption text-xs">{user.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border ${user.isActive
                                            ? 'bg-success/10 text-success border-success/20'
                                            : 'bg-destructive/10 text-destructive border-destructive/20'
                                            }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-success' : 'bg-destructive'}`} />
                                            {user.isActive ? 'Active' : 'Banned'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-wrap gap-1.5">
                                            {user.roles.map(role => (
                                                <span key={role} className="px-2 py-0.5 text-[10px] font-semibold bg-surface-inset text-text-body rounded-md border border-border-subtle">
                                                    {role}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => onEditUser(user)}
                                                className="px-3 py-1.5 text-xs font-medium bg-surface-inset text-text-body hover:bg-state-active rounded-md transition-colors border border-border-subtle flex items-center gap-1.5"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => onTimeout(user)}
                                                className="px-3 py-1.5 text-xs font-medium bg-surface-inset text-text-body hover:bg-state-active rounded-md transition-colors border border-border-subtle flex items-center gap-1.5"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                                                Timeout
                                            </button>
                                            <button
                                                onClick={() => onToggleStatus(user)}
                                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors border flex items-center gap-1.5 ${user.isActive
                                                    ? 'text-destructive hover:bg-destructive/10 border-destructive/20'
                                                    : 'text-success hover:bg-success/10 border-success/20'
                                                    }`}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                                {user.isActive ? 'Ban' : 'Unban'}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {!isLoading && totalPages > 1 && (
                <div className="flex justify-between items-center bg-surface p-3 rounded-xl border border-border-subtle shadow-sm">
                    <span className="text-xs font-medium text-text-caption">
                        Page <span className="text-text-heading font-bold">{page}</span> of <span className="text-text-heading font-bold">{totalPages}</span>
                    </span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => onPageChange(page - 1)}
                            disabled={page === 1}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-surface-raised hover:bg-state-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                            Previous
                        </button>
                        <button
                            onClick={() => onPageChange(page + 1)}
                            disabled={page === totalPages}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-surface-raised hover:bg-state-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                        >
                            Next
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}