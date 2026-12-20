import { useEffect, useState } from 'react';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { useNotificationStore } from '../stores/useNotificationStore';
import type { Notification } from '../types/Notification.type';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import { useDebugStore } from '@/stores/DebugStore';

type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export const useNotificationSignalR = () => {
    const addNotification = useNotificationStore((s) => s.addNotification);
    const fetchAll = useNotificationStore((s) => s.fetchAll);
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const addLog = useDebugStore((s) => s.addLog);
    const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');

    useEffect(() => {
        if (!isAuthenticated) return;

        let isMounted = true;

        const hubUrl = '/hubs/notifications';

        const connection = new HubConnectionBuilder()
            .withUrl(hubUrl, { withCredentials: true })
            .withAutomaticReconnect({
                nextRetryDelayInMilliseconds: retryContext => {
                    return Math.min(15000, Math.pow(2, retryContext.previousRetryCount) * 1000);
                }
            })
            .configureLogging(LogLevel.Information)
            .build();

        connection.on('ReceiveNotification', (notification: Notification) => {
            addNotification(notification);
            addLog({ type: 'signalr', message: `Received: ${notification.title}`, data: notification });
        });

        connection.onreconnecting(() => setConnectionState('reconnecting'));

        connection.onreconnected(() => {
            setConnectionState('connected');
            fetchAll(); // Catch up on any notifications missed during the drop window
        });

        connection.onclose(() => setConnectionState('disconnected'));

        const startConnection = async (retryCount = 0) => {
            if (!isMounted || !useAuthStore.getState().isAuthenticated) return;
            setConnectionState('connecting');

            try {
                await connection.start();
                if (isMounted) setConnectionState('connected');
                else connection.stop();
            } catch (err) {
                if (isMounted && useAuthStore.getState().isAuthenticated) {
                    setConnectionState('disconnected');
                    addLog({ type: 'error', message: 'SignalR Initial Connection Error', data: err });

                    const delay = Math.min(15000, Math.pow(2, retryCount) * 1000);
                    setTimeout(() => startConnection(retryCount + 1), delay);
                }
            }
        };

        // Verify session via fetchAll before starting SignalR to avoid unauthenticated 401 negotiate storms
        const initNotifications = async (retries = 1, delayMs = 500) => {
            try {
                if (!isMounted || !useAuthStore.getState().isAuthenticated) return;
                await fetchAll();
                if (isMounted && useAuthStore.getState().isAuthenticated) {
                    await startConnection();
                }
            } catch (err) {
                if (!isMounted || !useAuthStore.getState().isAuthenticated) return;
                if (retries > 0) {
                    addLog({ type: 'error', message: `Fetch failed, retrying in ${delayMs}ms...`, data: err });
                    setTimeout(() => initNotifications(retries - 1, delayMs), delayMs);
                } else {
                    addLog({ type: 'error', message: 'Failed to fetch notifications after retries', data: err });
                }
            }
        };

        initNotifications();

        return () => {
            isMounted = false;
            connection.stop();
        };
    }, [isAuthenticated, addNotification, fetchAll, addLog]);

    return { connectionState };
};