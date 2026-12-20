/**
 * Utility functions for formatting catalog item titles and locations cleanly
 * without duplicate prefixes and avoiding SERP truncation.
 */

/**
 * Returns a display-ready catalog item title, trimmed cleanly.
 */
export function formatProjectTitle(name?: string | null): string {
    const trimmed = (name || '').trim();
    return trimmed || 'Offre';
}

/**
 * Returns the pure normalized display name of the catalog item.
 */
export function getPureResidenceName(name?: string | null): string {
    return (name || '').trim();
}

/**
 * Formats a long address into a concise location for SEO SERP titles and badges.
 */
export function formatProjectLocation(location?: string | null): string {
    if (!location) return '';
    const loc = location.trim();
    const parts = loc.split(/[,/]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[parts.length - 2]}, ${parts[parts.length - 1]}`;
    }
    return loc;
}
