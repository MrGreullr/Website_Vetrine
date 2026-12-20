/**
 * Utility functions for optional analytics tracking in a React SPA.
 */

declare global {
    interface Window {
        fbq?: (action: string, eventName: string, params?: Record<string, unknown>) => void;
        _fbq?: unknown;
    }
}

/**
 * Trigger a PageView event on the Meta Pixel
 */
export function trackMetaPageView(): void {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        window.fbq('track', 'PageView');
    }
}

/**
 * Trigger a Lead event when a visitor submits an inquiry or reservation form
 */
export function trackMetaLead(params?: {
    content_name?: string;
    content_category?: string;
    value?: number;
    currency?: string;
}): void {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        window.fbq('track', 'Lead', {
            content_name: params?.content_name || 'Inquiry Submission',
            content_category: params?.content_category || 'General',
            value: params?.value,
            currency: params?.currency || 'USD',
            ...params
        });
    }
}

/**
 * Trigger a ViewContent event when a visitor explores a specific real estate project or unit
 */
export function trackMetaViewContent(params: {
    content_name: string;
    content_category?: string;
    content_ids?: string[];
    value?: number;
    currency?: string;
}): void {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        window.fbq('track', 'ViewContent', {
            content_name: params.content_name,
            content_category: params.content_category || 'Catalog Item',
            content_ids: params.content_ids,
            value: params.value,
            currency: params.currency || 'DZD'
        });
    }
}

/**
 * Trigger a Contact event when a visitor clicks WhatsApp, phone, or showroom contact
 */
export function trackMetaContact(method?: string): void {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        window.fbq('track', 'Contact', {
            content_name: method ? `Contact direct (${method})` : 'Contact direct',
            content_category: 'Service Commercial'
        });
    }
}
