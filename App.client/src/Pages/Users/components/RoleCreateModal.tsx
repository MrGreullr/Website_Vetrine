import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface RoleCreateModalProps {
    isOpen: boolean;
    isSaving: boolean;
    onClose: () => void;
    onSave: (name: string) => Promise<void>;
}

export default function RoleCreateModal({ isOpen, isSaving, onClose, onSave }: RoleCreateModalProps) {
    const { t } = useTranslation();
    const [name, setName] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        await onSave(name.trim());
        setName('');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-surface-floating border border-border-subtle w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-modal-in">
                <div className="p-6 border-b border-border-subtle bg-surface-raised/50">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-1.5 rounded-md bg-[#e0ddd5] text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                        </div>
                        <h3 className="text-xl font-heading font-bold text-text-heading">{t('users.roleCreateModal.title', 'Create New Role')}</h3>
                    </div>
                    <p className="text-sm text-text-caption mt-1">
                        {t('users.roleCreateModal.subtitle', 'Define a new custom access role for the platform.')}
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-5">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-text-caption uppercase tracking-wide">{t('users.roleCreateModal.roleName', 'Role Name')}</label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={t('users.roleCreateModal.roleNamePlaceholder', 'e.g., Moderator, Billing...')}
                                className="flex h-10 w-full rounded-lg border border-border bg-surface-inset px-3 py-2 text-sm text-text-heading placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent transition-shadow shadow-sm"
                            />
                        </div>
                    </div>

                    <div className="p-6 bg-surface-raised/50 border-t border-border-subtle flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle"
                            disabled={isSaving}
                        >
                            {t('users.roleCreateModal.cancel', 'Cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving || !name.trim()}
                            className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider flex items-center gap-2 shadow-sm hover:shadow-md disabled:opacity-50"
                        >
                            {isSaving ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                                    {t('users.roleCreateModal.saving', 'Creating...')}
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
                                    {t('users.roleCreateModal.submit', 'Create Role')}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}