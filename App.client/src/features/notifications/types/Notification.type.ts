export interface Notification {
    id: string;
    recipientUserId: string;
    type: string;
    title: string;
    message: string;
    data?: string;
    createdAt: string;
    readAt?: string | null;
}