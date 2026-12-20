import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Shield,
    Globe,
    Layers,
    Archive,
    ClipboardList,
    FolderKanban,
    FileText,
} from 'lucide-react';

interface ProfileManagementShortcutsProps {
    isSuperAdmin: boolean;
}

export const ProfileManagementShortcuts: React.FC<ProfileManagementShortcutsProps> = ({
    isSuperAdmin,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <div className="p-6 sm:p-7 rounded-3xl bg-surface-raised border border-border-subtle shadow-xs space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-primary/10 text-primary border border-primary/20 mb-1.5">
                        <Shield className="w-3 h-3" />
                        {t('profile.shortcutsBadge')}
                    </span>
                    <h3 className="text-lg font-heading font-bold text-text-heading">
                        {t('profile.shortcutsTitle')}
                    </h3>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <button
                    type="button"
                    onClick={() => navigate('/admin/media')}
                    className="p-3.5 rounded-2xl bg-surface hover:bg-surface-floating border border-border-subtle hover:border-secondary/30 text-start transition-all space-y-1.5 group cursor-pointer"
                >
                    <div className="p-2 w-fit rounded-lg bg-surface-raised text-text-heading group-hover:text-secondary transition-all">
                        <Layers className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-text-heading">{t('profile.shortcuts.mediaTitle')}</div>
                    <p className="text-[11px] text-text-caption">{t('profile.shortcuts.mediaDesc')}</p>
                </button>

                <button
                    type="button"
                    onClick={() => navigate('/admin/catalog')}
                    className="p-3.5 rounded-2xl bg-surface hover:bg-surface-floating border border-border-subtle hover:border-secondary/30 text-start transition-all space-y-1.5 group cursor-pointer"
                >
                    <div className="p-2 w-fit rounded-lg bg-surface-raised text-text-heading group-hover:text-secondary transition-all">
                        <FolderKanban className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-text-heading">{t('profile.shortcuts.catalogTitle')}</div>
                    <p className="text-[11px] text-text-caption">{t('profile.shortcuts.catalogDesc')}</p>
                </button>

                <button
                    type="button"
                    onClick={() => navigate('/admin/submissions')}
                    className="p-3.5 rounded-2xl bg-surface hover:bg-surface-floating border border-border-subtle hover:border-secondary/30 text-start transition-all space-y-1.5 group cursor-pointer"
                >
                    <div className="p-2 w-fit rounded-lg bg-surface-raised text-text-heading group-hover:text-secondary transition-all">
                        <FileText className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-text-heading">{t('profile.shortcuts.inquiriesTitle')}</div>
                    <p className="text-[11px] text-text-caption">{t('profile.shortcuts.inquiriesDesc')}</p>
                </button>

                {isSuperAdmin && (
                    <button
                        type="button"
                        onClick={() => navigate('/admin/archives')}
                        className="p-3.5 rounded-2xl bg-surface hover:bg-surface-floating border border-border-subtle hover:border-secondary/30 text-start transition-all space-y-1.5 group cursor-pointer"
                    >
                        <div className="p-2 w-fit rounded-lg bg-surface-raised text-text-heading group-hover:text-secondary transition-all">
                            <Archive className="w-4 h-4" />
                        </div>
                        <div className="text-xs font-bold text-text-heading">{t('profile.shortcuts.archivesTitle')}</div>
                        <p className="text-[11px] text-text-caption">{t('profile.shortcuts.archivesDesc')}</p>
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => navigate('/admin/audits')}
                    className="p-3.5 rounded-2xl bg-surface hover:bg-surface-floating border border-border-subtle hover:border-secondary/30 text-start transition-all space-y-1.5 group cursor-pointer"
                >
                    <div className="p-2 w-fit rounded-lg bg-surface-raised text-text-heading group-hover:text-secondary transition-all">
                        <ClipboardList className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-text-heading">{t('profile.shortcuts.auditsTitle')}</div>
                    <p className="text-[11px] text-text-caption">{t('profile.shortcuts.auditsDesc')}</p>
                </button>

                <button
                    type="button"
                    onClick={() => navigate('/admin/vitrine')}
                    className="p-3.5 rounded-2xl bg-surface hover:bg-surface-floating border border-border-subtle hover:border-secondary/30 text-start transition-all space-y-1.5 group cursor-pointer"
                >
                    <div className="p-2 w-fit rounded-lg bg-surface-raised text-text-heading group-hover:text-secondary transition-all">
                        <Globe className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-text-heading">{t('profile.shortcuts.vitrineTitle')}</div>
                    <p className="text-[11px] text-text-caption">{t('profile.shortcuts.vitrineDesc')}</p>
                </button>
            </div>
        </div>
    );
};
