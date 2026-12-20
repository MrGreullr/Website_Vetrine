import type { RoleDto } from '@/types/UserTypes';

interface RoleManagementTableProps {
    roles: RoleDto[];
    isLoading: boolean;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    onOpenCreateModal: () => void;
    onDeleteRole: (id: string) => Promise<void>;
    onEditRole?: (role: RoleDto) => void;
}

export default function RoleManagementTable({
    roles,
    isLoading,
    searchTerm,
    onSearchChange,
    onOpenCreateModal,
    onDeleteRole,
    onEditRole
}: RoleManagementTableProps) {
    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center bg-surface p-4 rounded-xl border border-border-subtle shadow-sm">
                <div className="relative w-full max-w-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                    <input
                        type="text"
                        placeholder="Search roles..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="flex h-10 w-full rounded-lg border border-border bg-surface-inset pl-10 pr-4 py-2 text-sm text-text-body placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                    />
                </div>
                <button
                    onClick={onOpenCreateModal}
                    className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider shadow-sm hover:shadow-md flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
                    Create Role
                </button>
            </div>

            <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface-raised shadow-sm">
                <table className="w-full text-sm text-left">
                    <thead className="bg-surface-sunken/40 text-text-caption uppercase text-[11px] font-bold tracking-wider border-b border-border-subtle">
                        <tr>
                            <th className="px-6 py-4 font-heading w-1/2">Role Name</th>
                            <th className="px-6 py-4 font-heading">Type</th>
                            <th className="px-6 py-4 text-right font-heading">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                        {isLoading ? (
                            <tr>
                                <td colSpan={3} className="px-6 py-16 text-center text-muted-foreground">
                                    <div className="flex flex-col items-center gap-3">
                                        <svg className="animate-spin h-6 w-6 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <span className="text-sm">Loading roles...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : roles.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="px-6 py-16 text-center text-muted-foreground">
                                    <div className="flex flex-col items-center gap-3">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-border-strong"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                                        <span>No roles found matching "{searchTerm}".</span>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            roles.map((role) => (
                                <tr key={role.id} className="hover:bg-state-hover transition-colors duration-150 group">
                                    <td className="px-6 py-4 font-semibold text-text-heading">
                                        {role.name}
                                    </td>
                                    <td className="px-6 py-4">
                                        {role.isSystemRole ? (
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-full bg-[#e0ddd5] text-primary border border-primary/20">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                                Core System
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-full bg-surface-inset text-text-body border border-border-subtle">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                                                Custom
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {!role.isSystemRole && (
                                            <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => onEditRole?.(role)}
                                                    className="px-3 py-1.5 text-xs font-medium text-info hover:bg-info/10 rounded-md transition-colors border border-info/20 flex items-center gap-1.5"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                                                    Permissions
                                                </button>
                                                <button
                                                    onClick={() => onDeleteRole(role.id)}
                                                    className="px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-md transition-colors border border-destructive/20 flex items-center gap-1.5"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}