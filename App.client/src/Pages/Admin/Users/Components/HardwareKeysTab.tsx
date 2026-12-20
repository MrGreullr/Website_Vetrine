import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, Unlink, RefreshCw, Loader2, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usersApi } from '@/features/users/API/UserAPI';
import type { AdminHardwareTokenDto } from '@/types/UserTypes';
import { formatLocalizedDateTime } from '@/utils/formatDate';

interface HardwareKeysTabProps {
    onNotify: (msg: string) => void;
    onError: (msg: string) => void;
}

export const HardwareKeysTab: React.FC<HardwareKeysTabProps> = ({ onNotify, onError }) => {
    const { t } = useTranslation();
    const [tokens, setTokens] = useState<AdminHardwareTokenDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [unbindingId, setUnbindingId] = useState<string | null>(null);

    const loadTokens = useCallback(async () => {
        setLoading(true);
        try {
            const data = await usersApi.getAllHardwareTokens();
            setTokens(data);
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to load hardware keys.'));
        } finally {
            setLoading(false);
        }
    }, [onError, t]);

    useEffect(() => {
        void loadTokens();
    }, [loadTokens]);

    const handleUnbind = async (token: AdminHardwareTokenDto) => {
        if (!window.confirm(t('accessControl.hardwareKeys.unbindConfirm', { name: token.userName }))) {
            return;
        }
        setUnbindingId(token.userId);
        try {
            await usersApi.adminUnregisterHardwareToken(token.userId);
            setTokens((prev) => prev.filter((x) => x.userId !== token.userId));
            onNotify(t('accessControl.hardwareKeys.unbindSuccess'));
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : t('common.error', 'Failed to unbind hardware key.'));
        } finally {
            setUnbindingId(null);
        }
    };

    return (
        <div className="bg-surface-raised border border-border-subtle rounded-2xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-base font-heading font-bold text-text-heading">
                        {t('accessControl.hardwareKeys.title')}
                    </h3>
                    <p className="text-xs text-text-caption mt-0.5">
                        {t('accessControl.hardwareKeys.subtitle')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => loadTokens()}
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
                            <th className="py-3.5 px-4">{t('accessControl.hardwareKeys.colUser')}</th>
                            <th className="py-3.5 px-4">{t('accessControl.hardwareKeys.colToken')}</th>
                            <th className="py-3.5 px-4">{t('accessControl.hardwareKeys.colKeyId')}</th>
                            <th className="py-3.5 px-4">{t('accessControl.hardwareKeys.colBoundAt')}</th>
                            <th className="py-3.5 px-4 text-end">{t('accessControl.hardwareKeys.colAction')}</th>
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
                        ) : tokens.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="py-12 text-center text-text-caption">
                                    <Shield className="w-7 h-7 mx-auto mb-2 opacity-40" />
                                    <span>{t('accessControl.hardwareKeys.empty')}</span>
                                </td>
                            </tr>
                        ) : (
                            tokens.map((tok) => {
                                const isUnbinding = unbindingId === tok.userId;
                                return (
                                    <tr key={tok.userId} className="hover:bg-state-hover transition-colors">
                                        <td className="py-3.5 px-4">
                                            <div className="font-bold text-text-heading">{tok.userName}</div>
                                            <div className="text-[11px] text-text-caption">{tok.userEmail}</div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/10 text-secondary border border-secondary/20 font-semibold">
                                                <KeyRound className="w-3.5 h-3.5" />
                                                {tok.tokenName}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-[11px] text-text-caption">
                                            {tok.keyId || '—'}
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-text-caption whitespace-nowrap">
                                            {tok.boundAt ? formatLocalizedDateTime(tok.boundAt) : '—'}
                                        </td>
                                        <td className="py-3.5 px-4 text-end whitespace-nowrap">
                                            <button
                                                type="button"
                                                disabled={isUnbinding}
                                                onClick={() => handleUnbind(tok)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground border border-destructive/20 transition-all cursor-pointer disabled:opacity-50"
                                            >
                                                {isUnbinding ? (
                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <Unlink className="w-3 h-3" />
                                                )}
                                                <span>{isUnbinding ? t('accessControl.hardwareKeys.unbinding') : t('accessControl.hardwareKeys.unbindBtn')}</span>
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
