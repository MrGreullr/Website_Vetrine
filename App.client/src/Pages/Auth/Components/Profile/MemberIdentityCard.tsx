import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    PhoneCall,
    MessageCircle,
    ExternalLink,
    Copy,
    Check,
    LogOut,
    CheckCircle2,
    Clock,
} from 'lucide-react';
import type { useSiteSettings } from '@/features/settings/useSiteSettings';
import type { useAuthStore } from '@/features/authentication/stores/AuthStore';

interface MemberIdentityCardProps {
    user: ReturnType<typeof useAuthStore.getState>['user'];
    initials: string;
    copiedEmail: boolean;
    companyInfo: ReturnType<typeof useSiteSettings>['companyInfo'];
    onCopyEmail: () => void;
    onLogout: () => void;
}

export const MemberIdentityCard: React.FC<MemberIdentityCardProps> = ({
    user,
    initials,
    copiedEmail,
    companyInfo,
    onCopyEmail,
    onLogout,
}) => {
    const { t } = useTranslation();

    return (
        <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-surface-raised border border-border-subtle shadow-xs flex flex-col items-center text-center relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-secondary/40 via-secondary to-secondary/40" />

                {/* Avatar Monogram */}
                <div className="relative mt-2 mb-4">
                    <div className="h-24 w-24 rounded-full bg-surface border-4 border-secondary/30 text-secondary font-heading font-bold text-3xl flex items-center justify-center shadow-md">
                        {initials}
                    </div>
                    <span
                        className="absolute bottom-1 end-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-surface shadow-xs"
                        title={t('profile.activeBadgeTitle')}
                    />
                </div>

                {/* Name & Email */}
                <h2 className="text-xl font-heading font-bold text-text-heading">
                    {user?.firstName} {user?.lastName}
                </h2>

                <div className="flex items-center gap-2 mt-1 mb-4 text-xs text-text-caption">
                    <span>{user?.email}</span>
                    <button
                        type="button"
                        onClick={onCopyEmail}
                        title={t('profile.copyEmailTitle')}
                        className="p-1 rounded-md hover:bg-surface text-text-caption hover:text-text-heading transition-all cursor-pointer"
                    >
                        {copiedEmail ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" />
                        )}
                    </button>
                </div>

                {/* Roles Badge */}
                <div className="flex flex-wrap justify-center gap-1.5 mb-6">
                    {user?.roles && user.roles.length > 0 ? (
                        user.roles.map((role, idx) => (
                            <span
                                key={idx}
                                className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-secondary/15 text-secondary border border-secondary/25"
                            >
                                {role === 'Admin' ? t('profile.superAdminRole') : role}
                            </span>
                        ))
                    ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-surface border border-border-subtle text-text-caption">
                            {t('profile.partnerRole')}
                        </span>
                    )}
                </div>

                {/* Key Stats / Meta */}
                <div className="w-full pt-4 border-t border-border-subtle grid grid-cols-2 gap-2 text-start text-xs">
                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                        <span className="text-[10px] uppercase font-bold text-text-caption tracking-wider">
                            {t('profile.accountStatus')}
                        </span>
                        <div className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('profile.active')}</span>
                        </div>
                    </div>
                    <div className="p-3 rounded-xl bg-surface border border-border-subtle">
                        <span className="text-[10px] uppercase font-bold text-text-caption tracking-wider">
                            {t('profile.sessionLabel')}
                        </span>
                        <div className="font-semibold text-text-heading flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-secondary" />
                            <span>{t('profile.connectedStatus')}</span>
                        </div>
                    </div>
                </div>

                {/* Logout Action */}
                <button
                    type="button"
                    onClick={onLogout}
                    className="w-full mt-5 px-4 py-2.5 rounded-xl text-xs font-bold bg-surface hover:bg-destructive/10 text-text-body hover:text-destructive border border-border-subtle hover:border-destructive/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                    <LogOut className="w-4 h-4" />
                    <span>{t('auth.logout')}</span>
                </button>
            </div>

            {/* Customer Care Hotline Box */}
            <div className="p-6 rounded-3xl bg-surface-raised border border-border-subtle shadow-xs space-y-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-secondary/15 text-secondary">
                        <PhoneCall className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-text-heading">
                        {t('profile.conciergeTitle')}
                    </h3>
                </div>
                <p className="text-xs text-text-body leading-relaxed">
                    {t('profile.conciergeDesc')}
                </p>
                <div className="pt-2 flex flex-col gap-2">
                    <a
                        href={companyInfo.whatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
                    >
                        <MessageCircle className="w-4 h-4" />
                        <span>{t('profile.whatsappBtn')}</span>
                        <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                    {companyInfo.phone && (
                        <a
                            href={`tel:${companyInfo.phone}`}
                            className="px-3.5 py-2 rounded-xl bg-surface hover:bg-state-hover border border-border-subtle text-text-heading text-xs font-bold flex items-center justify-center gap-2 transition-all"
                        >
                            <PhoneCall className="w-3.5 h-3.5 text-secondary" />
                            <span>{companyInfo.phone}</span>
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
};
