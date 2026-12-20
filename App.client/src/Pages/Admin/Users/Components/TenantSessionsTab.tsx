import React, { useState, useEffect, useCallback } from 'react';
import { Monitor, Globe, LogOut, RefreshCw, Loader2, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usersApi } from '@/features/users/API/UserAPI';
import type { AdminUserSessionDto } from '@/types/UserTypes';

interface TenantSessionsTabProps {
    onNotify: (msg: string) => void;
    onError: (msg: string) => void;
}

export const TenantSessionsTab: React.FC<TenantSessionsTabProps> = ({ onNotify, onError }) => {
    const { t } = useTranslation();
    const [sessions, setSessions] = useState<AdminUserSessionDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [revokingKey, setRevokingKey] = useState<string | null>(null);

    const loadSessions = useCallback(async () => {
        setLoading(true);
        try {
            const data = await usersApi.getAllActiveSessions();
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

    const handleRevoke = async (session: AdminUserSessionDto) => {
        const key = `${session.userId}:${session.id}`;
        setRevokingKey(key);
        try {
            await usersApi.adminRevokeSession(session.userId, session.id);
            setSessions((prev) => prev.filter((s) => !(s.userId === session.userId && s.id === session.id)));
            onNotify(t('accessControl.sessions.revokeSuccess'));
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to revoke session.'));
        } finally {
            setRevokingKey(null);
        }
    };

    return (
        <div className="bg-surface-raised border border-border-subtle rounded-2xl overflow-hidden shadow-sm space-y-0">
            <div className="p-5 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-base font-heading font-bold text-text-heading">
                        {t('accessControl.sessions.title')}
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('accessControl.sessions.subtitle')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => loadSessions()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border-subtle hover:bg-state-hover text-xs font-bold text-text-body transition-colors cursor-pointer disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>{t('common.refresh', 'Refresh')}</span>
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                    <thead className="bg-surface-sunken/70 border-b border-border-subtle text-[10px] font-bold uppercase tracking-wider text-text-caption">
                        <tr>
                            <th className="py-3.5 px-4">{t('accessControl.sessions.colUser')}</th>
                            <th className="py-3.5 px-4">{t('accessControl.sessions.colDevice')}</th>
                            <th className="py-3.5 px-4">{t('accessControl.sessions.colLocation')}</th>
                            <th className="py-3.5 px-4">{t('accessControl.sessions.colActivity')}</th>
                            <th className="py-3.5 px-4 text-end">{t('accessControl.sessions.colAction')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                        {loading ? (
                            <tr>
                                <td colSpan={5} className="py-12 text-center text-text-caption">
                                    <Loader2 className="w-6 h-6 animate-spin text-secondary mx-auto mb-2" />
                                    <span>{t('common.loading', 'Loading...')}</span>
                                </td>
                            </tr>
                        ) : sessions.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="py-12 text-center text-text-caption">
                                    <ShieldAlert className="w-7 h-7 mx-auto mb-2 opacity-40" />
                                    <span>{t('accessControl.sessions.empty')}</span>
                                </td>
                            </tr>
                        ) : (
                            sessions.map((session) => {
                                const key = `${session.userId}:${session.id}`;
                                const isRevoking = revokingKey === key;
                                return (
                                    <tr key={key} className="hover:bg-state-hover transition-colors">
                                        <td className="py-3.5 px-4">
                                            <div className="font-bold text-text-heading">{session.userName}</div>
                                            <div className="text-[11px] text-text-caption">{session.userEmail}</div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-2 text-text-body">
                                                <Monitor className="w-3.5 h-3.5 text-secondary shrink-0" />
                                                <span className="truncate max-w-[220px]">{session.device}</span>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-text-caption">
                                            <div className="flex items-center gap-1.5">
                                                <Globe className="w-3.5 h-3.5 text-secondary shrink-0" />
                                                <span>{session.location}</span>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-text-caption">{session.time}</span>
                                                {session.current && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                                        {t('accessControl.sessions.currentSession')}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 text-end whitespace-nowrap">
                                            <button
                                                type="button"
                                                disabled={isRevoking}
                                                onClick={() => handleRevoke(session)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-all cursor-pointer disabled:opacity-50"
                                            >
                                                {isRevoking ? (
                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <LogOut className="w-3 h-3" />
                                                )}
                                                <span>{isRevoking ? t('accessControl.sessions.revoking') : t('accessControl.sessions.revokeBtn')}</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
