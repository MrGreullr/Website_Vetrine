import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Mail, MailOpen, Trash2 } from 'lucide-react';
import type { Notification } from '@/features/notifications/types/Notification.type';
import { useNotificationStore } from '@/features/notifications/stores/useNotificationStore';
import { formatLocalizedDate, formatLocalizedTime } from '@/utils/formatDate';

/** Extracts an internal route from the notification's JSON Data payload, if present. */
const extractLink = (data?: string): string | null => {
    if (!data) return null;
    try {
        const parsed = JSON.parse(data) as { link?: unknown };
        return typeof parsed.link === 'string' && parsed.link.startsWith('/') ? parsed.link : null;
    } catch {
        return null;
    }
};

// Utility to format date for the dropdown item
const formatDateTime = (dateString?: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
        return formatLocalizedTime(date, { hour: '2-digit', minute: '2-digit' });
    }
    return formatLocalizedDate(date, { month: 'short', day: 'numeric' }) +
        ' ' +
        formatLocalizedTime(date, { hour: '2-digit', minute: '2-digit' });
};

export const NotificationItem: React.FC<{ item: Notification }> = ({ item }) => {
    const { t } = useTranslation();
    const { markAsRead, markAsUnread, deleteNotification } = useNotificationStore();
    const navigate = useNavigate();
    const isUnread = !item.readAt;
    const link = extractLink(item.data);

    const handleToggleRead = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent triggering parent clicks
        if (isUnread) markAsRead(item.id);
        else markAsUnread(item.id);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent triggering parent clicks
        deleteNotification(item.id);
    };

    const handleMainClick = () => {
        if (isUnread) markAsRead(item.id);
        if (link) navigate(link);
    };

    return (
        <div
            onClick={handleMainClick}
            className={`group relative p-3 rounded-lg border text-sm transition-all cursor-pointer flex gap-2 ${isUnread
                    ? 'bg-[#e0ddd5] border-primary/20 shadow-sm'
                    : 'bg-card border-border opacity-75'
                }`}
        >
            <div className="flex-1 space-y-1 pr-6">
                <div className="flex justify-between items-start mb-1 gap-2">
                    <span className={`font-semibold leading-tight ${isUnread ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {item.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap font-mono shrink-0">
                        {formatDateTime(item.createdAt)}
                    </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{item.message}</p>
                {link && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary mt-1">
                        {t('common.open', 'Open')} <ArrowRight className="w-3 h-3" />
                    </span>
                )}
            </div>

            {/* Hover Actions (Absolute positioning to overlay on the right edge) */}
            <div className="absolute end-2 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm p-1 rounded-md border shadow-sm">
                <button
                    onClick={handleToggleRead}
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors"
                    title={isUnread ? t('notificationsHub.markRead', 'Mark as read') : t('notificationsHub.markUnread', 'Mark as unread')}
                >
                    {isUnread ? <MailOpen className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
                </button>
                <button
                    onClick={handleDelete}
                    className="p-1 hover:bg-rose-500/10 rounded text-muted-foreground hover:text-rose-500 transition-colors"
                    title={t('common.delete', 'Delete')}
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );
};  