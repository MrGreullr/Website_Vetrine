import i18n from '@/lib/i18next';

const LOCALE_MAP: Record<string, string> = {
    en: 'en-US',
    fr: 'fr-FR',
    ar: 'ar-DZ',
};

export function resolveActiveIntlLocale(langOverride?: string): string {
    const raw = (langOverride || i18n.resolvedLanguage || i18n.language || 'en').toLowerCase();
    const base = raw.split('-')[0];
    return LOCALE_MAP[base] || 'en-US';
}

export function formatLocalizedDate(
    value: string | number | Date | null | undefined,
    options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
    langOverride?: string
): string {
    if (value == null || value === '') return '—';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);

    try {
        return new Intl.DateTimeFormat(resolveActiveIntlLocale(langOverride), options).format(date);
    } catch {
        return date.toISOString().split('T')[0];
    }
}

export function formatLocalizedDateTime(
    value: string | number | Date | null | undefined,
    options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    },
    langOverride?: string
): string {
    return formatLocalizedDate(value, options, langOverride);
}

export function formatLocalizedTime(
    value: string | number | Date | null | undefined,
    options: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    },
    langOverride?: string
): string {
    return formatLocalizedDate(value, options, langOverride);
}

export function formatLocalizedNumber(
    value: number | null | undefined,
    langOverride?: string
): string {
    if (value == null || Number.isNaN(value)) return '0';
    try {
        return new Intl.NumberFormat(resolveActiveIntlLocale(langOverride)).format(value);
    } catch {
        return String(value);
    }
}

export function formatBytes(bytes: number | null | undefined, decimals = 1): string {
    if (bytes == null || Number.isNaN(bytes) || bytes <= 0) return '0 B';
    const k = 1024;
    const dm = Math.max(0, decimals);
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
