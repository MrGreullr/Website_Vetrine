import React, { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNotificationStore } from '@/features/notifications/stores/useNotificationStore';
import { useNotificationSignalR } from '@/features/notifications/hooks/useNotificationSignalR';
import { NotificationItem } from '@/components/Notifications/NotificationItem';

export const NotificationBell: React.FC = () => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    // 1. Initialize SignalR listener and trigger initial notifications fetch on header mount
    const { connectionState } = useNotificationSignalR();

    // 2. Read state from Zustand store
    const { notifications, markAllAsRead, unreadCount, fetchAll } = useNotificationStore();

    // Safety fallback: ensure notifications are fetched when the dropdown opens
    const handleToggleDropdown = () => {
        if (!isOpen && notifications.length === 0) {
            fetchAll();
        }
        setIsOpen(!isOpen);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={handleToggleDropdown}
                className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded border border-transparent bg-transparent text-text-caption hover:text-text-heading hover:bg-state-hover transition-all duration-300 cursor-pointer group"
                aria-label={t('common.notifications', 'Notifications')}
            >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />

                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-foreground ring-2 ring-background">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute end-0 mt-2 w-80 sm:w-96 bg-surface-floating text-foreground rounded shadow-md border border-border z-50 overflow-hidden animate-modal-in">
                    <div className="p-3 border-b border-border flex items-center justify-between bg-muted/50">
                        <div className="flex items-center gap-2">
                            <h4 className="font-heading font-semibold text-sm">{t('notificationsHub.title')}</h4>
                            {/* Live connection state indicator */}
                            <span
                                className={`w-2 h-2 rounded-full ${connectionState === 'connected' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}
                                title={`SignalR: ${connectionState}`}
                            />
                        </div>
                        {unreadCount > 0 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    markAllAsRead();
                                }}
                                className="text-xs text-primary hover:text-primary-hover transition-colors font-medium"
                            >
                                {t('notificationsHub.markAllRead')}
                            </button>
                        )}
                    </div>

                    <div className="max-h-[60vh] overflow-y-auto p-2 space-y-2">
                        {notifications.length === 0 ? (
                            <p className="text-xs text-center py-8 text-text-caption">
                                {t('notificationsHub.emptyTitle')}
                            </p>
                        ) : (
                            <>
                                {notifications.slice(0, 5).map((item) => (
                                    <NotificationItem key={item.id} item={item} />
                                ))}
                                {notifications.length > 5 && (
                                    <p className="text-xs text-center text-text-caption py-1">
                                        +{notifications.length - 5}
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    <div className="p-2 border-t border-border text-center bg-muted/30">
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                navigate('/notifications');
                            }}
                            className="text-xs font-medium text-primary hover:text-primary-hover transition-colors w-full py-1.5"
                        >
                            {t('notificationsHub.viewAll')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};