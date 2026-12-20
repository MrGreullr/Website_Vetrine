/**
 * Robust utility for extracting human-readable error messages from Axios / RFC 7807 ProblemDetails
 * and backend validation exceptions.
 */
export function extractApiErrorMessage(
    error: unknown,
    fallback = "Une erreur inattendue est survenue lors de l'enregistrement."
): string {
    if (!error) return fallback;

    const err = error as {
        response?: {
            data?: {
                detail?: string;
                message?: string;
                title?: string;
                errors?: string[] | Record<string, string[]>;
            };
        };
        message?: string;
    };

    const data = err.response?.data;

    // 1. Check RFC 7807 problem details detail string
    if (data?.detail && typeof data.detail === 'string' && data.detail.trim().length > 0) {
        return data.detail;
    }

    // 2. Check direct message property
    if (data?.message && typeof data.message === 'string' && data.message.trim().length > 0) {
        return data.message;
    }

    // 3. Check validation errors array or dictionary
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
        return data.errors.join(' ');
    }
    if (data?.errors && typeof data.errors === 'object') {
        const messages = Object.values(data.errors).flat().filter(Boolean);
        if (messages.length > 0) {
            return messages.join(' ');
        }
    }

    // 4. Check problem details title
    if (data?.title && typeof data.title === 'string' && data.title.trim().length > 0) {
        return data.title;
    }

    // 5. Fallback to Javascript Error.message if valid
    if (err.message && typeof err.message === 'string' && err.message !== '[object Object]') {
        return err.message;
    }

    return fallback;
}
