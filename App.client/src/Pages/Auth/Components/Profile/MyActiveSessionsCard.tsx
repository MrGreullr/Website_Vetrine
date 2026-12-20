import React, { useState, useEffect, useCallback } from 'react';
import { Monitor, Globe, LogOut, RefreshCw, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/features/authentication/API/authAPI';
import type { UserSession } from '@/types/AuthTypes';

interface MyActiveSessionsCardProps {
    onNotify: (msg: string) => void;
    onError: (msg: string) => void;
}

export const MyActiveSessionsCard: React.FC<MyActiveSessionsCardProps> = ({ onNotify, onError }) => {
    const { t } = useTranslation();
    const [sessions, setSessions] = useState<UserSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [revokingId, setRevokingId] = useState<string | null>(null);

    const loadSessions = useCallback(async () => {
        setLoading(true);
        try {
            const data = await authApi.getSessions();
            setSessions(data);
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to load sessions.'));
        } finally {
            setLoading(false);
        }
    }, [onError, t]);

    useEffect(() => {
        void loadSessions();
    }, [loadSessions]);

    const handleRevoke = async (session: UserSession) => {
        setRevokingId(session.id);
        try {
            await authApi.revokeSession(session.id);
            setSessions((prev) => prev.filter((s) => s.id !== session.id));
            onNotify(t('profileSecurity.sessions.revokeOtherSuccess'));
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to revoke session.'));
        } finally {
            setRevokingId(null);
        }
    };

    return (
        <div className="bg-surface-raised border border-border-subtle rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-base font-heading font-bold text-text-heading">
                        {t('profileSecurity.sessions.title')}
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('profileSecurity.sessions.subtitle')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => loadSessions()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle hover:bg-state-hover text-xs font-bold text-text-body cursor-pointer disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>{t('common.refresh', 'Refresh')}</span>
                </button>
            </div>

            {loading ? (
                <div className="py-10 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-secondary" />
                </div>
            ) : sessions.length === 0 ? (
                <p className="text-xs text-text-caption py-6 text-center">{t('accessControl.sessions.empty')}</p>
            ) : (
                <div className="space-y-3">
                    {sessions.map((session) => (
                        <div
                            key={session.id}
                            className="p-4 rounded-xl bg-surface border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                            <div className="flex items-start gap-3">
                                <Monitor className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-bold text-text-heading">{session.device}</span>
                                        {session.current && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                                {t('profileSecurity.sessions.currentBadge')}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-caption mt-1 font-mono">
                                        <span className="inline-flex items-center gap-1">
                                            <Globe className="w-3 h-3" />
                                            {session.location}
                                        </span>
                                        <span>{session.time}</span>
                                    </div>
                                </div>
                            </div>

                            {!session.current && (
                                <button
                                    type="button"
                                    disabled={revokingId === session.id}
                                    onClick={() => handleRevoke(session)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-colors cursor-pointer disabled:opacity-50 self-end sm:self-center"
                                >
                                    {revokingId === session.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <LogOut className="w-3.5 h-3.5" />
                                    )}
                                    <span>{t('profileSecurity.sessions.revokeBtn')}</span>
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
