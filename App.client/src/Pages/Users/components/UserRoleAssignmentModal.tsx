import { useTranslation } from 'react-i18next';
import type { UserDto } from '@/types/UserTypes';

interface UserRoleModalProps {
    user: UserDto | null;
    availableRoles: string[];
    selectedRoles: string[];
    isSaving: boolean;
    onClose: () => void;
    onRoleToggle: (role: string) => void;
    onSave: () => void;
}

export default function UserRoleModal({ user, availableRoles, selectedRoles, isSaving, onClose, onRoleToggle, onSave }: UserRoleModalProps) {
    const { t } = useTranslation();
    if (!user) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-surface-floating border border-border-subtle w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-modal-in">
                <div className="p-6 border-b border-border-subtle bg-surface-raised/50">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-1.5 rounded-md bg-[#e0ddd5] text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
                        </div>
                        <h3 className="text-xl font-heading font-bold text-text-heading">{t('users.roleAssignModal.title', 'Manage Roles')}</h3>
                    </div>
                    <p className="text-sm text-text-caption mt-1">
                        {t('users.roleAssignModal.subtitle', 'Updating roles for {{name}}', { name: `${user.firstName} ${user.lastName}` })}
                    </p>
                </div>

                <div className="p-6 space-y-2 max-h-[50vh] overflow-y-auto">
                    {availableRoles.map(role => (
                        <label key={role} className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${selectedRoles.includes(role) ? 'bg-state-selected border-primary/30' : 'bg-surface border-border-subtle hover:border-border hover:bg-state-hover'}`}>
                            <div className="relative flex items-center">
                                <input
                                    type="checkbox"
                                    checked={selectedRoles.includes(role)}
                                    onChange={() => onRoleToggle(role)}
                                    className="peer sr-only"
                                />
                                <div className="w-4 h-4 rounded border border-border bg-surface-inset peer-checked:bg-primary peer-checked:border-primary transition-colors flex items-center justify-center shrink-0">
                                    {selectedRoles.includes(role) && (
                                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary-foreground"><path d="M20 6 9 17l-5-5" /></svg>
                                    )}
                                </div>
                            </div>
                            <span className="text-sm font-medium text-text-heading">{role}</span>
                        </label>
                    ))}
                </div>

                <div className="p-6 bg-surface-raised/50 border-t border-border-subtle flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle"
                        disabled={isSaving}
                    >
                        {t('users.roleAssignModal.cancel', 'Cancel')}
                    </button>
                    <button
                        onClick={onSave}
                        disabled={isSaving}
                        className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider flex items-center gap-2 shadow-sm hover:shadow-md disabled:opacity-60"
                    >
                        {isSaving ? (
                            <>
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                                {t('users.roleAssignModal.saving', 'Saving...')}
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                {t('users.roleAssignModal.saveAssignments', 'Save Roles')}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}