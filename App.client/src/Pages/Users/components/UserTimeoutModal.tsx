import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { UserDto } from '@/types/UserTypes';

interface UserTimeoutModalProps {
    user: UserDto | null;
    isSaving: boolean;
    onClose: () => void;
    onSave: (lockoutEnd: string | null) => void;
}

export default function UserTimeoutModal({ user, isSaving, onClose, onSave }: UserTimeoutModalProps) {
    const { t } = useTranslation();
    const [selectedDuration, setSelectedDuration] = useState<string>('clear');

    if (!user) return null;

    const handleSubmit = () => {
        const now = new Date();

        if (selectedDuration === 'clear') {
            onSave(null);
            return;
        }

        if (selectedDuration === '1h') {
            now.setHours(now.getHours() + 1);
            onSave(now.toISOString());
            return;
        }

        if (selectedDuration === '24h') {
            now.setHours(now.getHours() + 24);
            onSave(now.toISOString());
            return;
        }

        if (selectedDuration === '7d') {
            now.setDate(now.getDate() + 7);
            onSave(now.toISOString());
            return;
        }

        if (selectedDuration === '30d') {
            now.setDate(now.getDate() + 30);
            onSave(now.toISOString());
            return;
        }

        onSave(null);
    };

    const options = [
        { value: 'clear', label: t('users.timeoutModal.clearLabel', 'Clear Timeout / Lift Lockout'), desc: t('users.timeoutModal.clearDesc', 'Restore full access immediately'), severity: 'success' as const },
        { value: '1h', label: t('users.timeoutModal.1hLabel', 'Lockout for 1 Hour'), desc: t('users.timeoutModal.1hDesc', 'Temporary suspension'), severity: 'warning' as const },
        { value: '24h', label: t('users.timeoutModal.24hLabel', 'Lockout for 24 Hours'), desc: t('users.timeoutModal.24hDesc', 'Day-long restriction'), severity: 'warning' as const },
        { value: '7d', label: t('users.timeoutModal.7dLabel', 'Lockout for 7 Days'), desc: t('users.timeoutModal.7dDesc', 'Week-long suspension'), severity: 'destructive' as const },
        { value: '30d', label: t('users.timeoutModal.30dLabel', 'Lockout for 30 Days'), desc: t('users.timeoutModal.30dDesc', 'Extended restriction'), severity: 'destructive' as const },
    ];

    const severityStyles = {
        success: 'border-success/20 hover:border-success/40 hover:bg-success/5',
        warning: 'border-warning/20 hover:border-warning/40 hover:bg-warning/5',
        destructive: 'border-destructive/20 hover:border-destructive/40 hover:bg-destructive/5',
    };

    const activeSeverityStyles = {
        success: 'bg-success/10 border-success/40',
        warning: 'bg-warning/10 border-warning/40',
        destructive: 'bg-destructive/10 border-destructive/40',
    };

    const dotStyles = {
        success: 'bg-success',
        warning: 'bg-warning',
        destructive: 'bg-destructive',
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="bg-surface-floating border border-border-subtle w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-modal-in">
                <div className="p-6 border-b border-border-subtle bg-surface-raised/50">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-1.5 rounded-md bg-warning/10 text-warning">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
                        </div>
                        <h3 className="text-xl font-heading font-bold text-text-heading">{t('users.timeoutModal.title', 'Set Account Timeout')}</h3>
                    </div>
                    <p className="text-sm text-text-caption mt-1">
                        {t('users.timeoutModal.subtitle', 'Select a lockout duration')}
                    </p>
                </div>

                <div className="p-6 space-y-2.5">
                    {options.map(opt => {
                        const isActive = selectedDuration === opt.value;
                        return (
                            <label key={opt.value} className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${isActive ? activeSeverityStyles[opt.severity] : severityStyles[opt.severity]} ${!isActive ? 'bg-surface' : ''}`}>
                                <input
                                    type="radio"
                                    name="timeout-duration"
                                    value={opt.value}
                                    checked={isActive}
                                    onChange={() => setSelectedDuration(opt.value)}
                                    className="sr-only"
                                />
                                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isActive ? dotStyles[opt.severity] : 'bg-border-strong'}`} />
                                <div className="flex-1">
                                    <div className="text-sm font-semibold text-text-heading">{opt.label}</div>
                                    <div className="text-[11px] text-text-caption mt-0.5">{opt.desc}</div>
                                </div>
                                {isActive && (
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-text-heading"><path d="M20 6 9 17l-5-5" /></svg>
                                )}
                            </label>
                        );
                    })}
                </div>

                <div className="p-6 bg-surface-raised/50 border-t border-border-subtle flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm font-medium text-text-body bg-transparent hover:bg-state-hover rounded-lg transition-colors border border-border-subtle"
                        disabled={isSaving}
                    >
                        {t('users.timeoutModal.cancel', 'Cancel')}
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={isSaving}
                        className="px-5 py-2.5 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary-hover active:bg-primary-active rounded-lg transition-all uppercase tracking-wider flex items-center gap-2 shadow-sm hover:shadow-md disabled:opacity-60"
                    >
                        {isSaving ? (
                            <>
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                                {t('users.timeoutModal.applying', 'Applying...')}
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                {t('users.timeoutModal.applyTimeout', 'Apply Lockout')}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}