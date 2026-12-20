import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNotificationStore } from '@/features/notifications/stores/useNotificationStore';
import { ArrowRight, Mail, MailOpen, Trash2 } from 'lucide-react';
import type { Notification } from '@/features/notifications/types/Notification.type';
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

const formatDateLabel = (dateString?: string): string => {
    if (!dateString) return 'Unknown Date';
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

    return formatLocalizedDate(date, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
};

const formatTime = (dateString?: string): string => {
    if (!dateString) return '';
    return formatLocalizedTime(dateString, {
        hour: '2-digit',
        minute: '2-digit'
    });
};

export default function NotificationsPage() {
    const { t } = useTranslation();
    const {
        notifications,
        isLoading,
        markAsRead,
        markAsUnread,
        deleteNotification,
        markAllAsRead,
        unreadCount,
        fetchAll
    } = useNotificationStore();
    const navigate = useNavigate();

    const handleItemClick = (item: Notification) => {
        const link = extractLink(item.data);
        if (!item.readAt) markAsRead(item.id);
        if (link) navigate(link);
    };

    // Trigger initial fetch on mount
    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    // Safely group items with fallback checks
    const groupedNotifications = useMemo(() => {
        const groups: Record<string, Notification[]> = {};
        if (!Array.isArray(notifications)) return groups;

        notifications.forEach((item) => {
            if (!item) return;
            const label = formatDateLabel(item.createdAt);
            if (!groups[label]) groups[label] = [];
            groups[label].push(item);
        });
        return groups;
    }, [notifications]);

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{t('notificationsHub.title')}</h1>
                    <p className="text-sm text-muted-foreground">{t('notificationsHub.subtitle')}</p>
                </div>
                {unreadCount > 0 && (
                    <button
                        onClick={() => markAllAsRead()}
                        className="px-4 py-2 text-xs font-medium rounded-lg bg-[#e0ddd5] text-primary hover:bg-primary/20 transition-colors"
                    >
                        {t('notificationsHub.markAllRead')} ({unreadCount})
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="text-center py-12 text-muted-foreground text-sm flex flex-col items-center gap-2">
                    <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></span>
                    {t('common.loading', 'Loading...')}
                </div>
            ) : Object.keys(groupedNotifications).length === 0 ? (
                <div className="text-center py-12 border border-dashed rounded-xl text-muted-foreground text-sm">
                    {t('notificationsHub.emptyTitle')}
                </div>
            ) : (
                <div className="space-y-6">
                    {Object.entries(groupedNotifications).map(([dateLabel, items]) => (
                        <div key={dateLabel} className="space-y-3">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
                                {dateLabel}
                            </h2>
                            <div className="space-y-2">
                                {items.map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => handleItemClick(item)}
                                        className={`group relative flex items-start justify-between p-4 rounded-xl border transition-all cursor-pointer ${!item.readAt
                                                ? 'bg-card border-border shadow-sm'
                                                : 'bg-muted/30 border-border/40 opacity-75'
                                            }`}
                                    >
                                        <div className="space-y-1 pr-4 flex-1">
                                            <div className="flex items-center gap-2">
                                                {!item.readAt && (
                                                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                                )}
                                                <p className="text-sm font-medium leading-none">{item.title}</p>
                                            </div>
                                            <p className="text-xs text-muted-foreground">{item.message}</p>
                                            {extractLink(item.data) && (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                                                    Open <ArrowRight className="w-3 h-3" />
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="text-xs text-muted-foreground font-mono">
                                                {formatTime(item.createdAt)}
                                            </span>

                                            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                                {item.readAt ? (
                                                    <button
                                                        onClick={() => markAsUnread(item.id)}
                                                        className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground transition-colors"
                                                        title="Mark as unread"
                                                    >
                                                        <Mail className="w-3.5 h-3.5" />
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => markAsRead(item.id)}
                                                        className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground transition-colors"
                                                        title="Mark as read"
                                                    >
                                                        <MailOpen className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => deleteNotification(item.id)}
                                                    className="p-1.5 hover:bg-rose-500/10 rounded-md text-muted-foreground hover:text-rose-500 transition-colors"
                                                    title="Delete notification"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}