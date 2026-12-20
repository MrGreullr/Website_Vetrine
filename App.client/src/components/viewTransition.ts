import { flushSync } from 'react-dom';

let transitionLock = false;

export interface ViewTransitionInstance {
    ready: Promise<void>;
    finished: Promise<void>;
    skipTransition: () => void;
}

/**
 * Safely starts a View Transition.
 * - Skips animation if the API is unavailable.
 * - Falls back to instant DOM update if another transition is already running.
 * - Calls onReady when the transition is ready so the caller can inject custom styles/animations.
 * - Guarantees cleanup is called once the transition finishes or is aborted.
 */
export function startSafeViewTransition(
    updateDOM: () => void,
    onReady?: (transition: ViewTransitionInstance) => (() => void) | void
): void {
    const doc = document as Document & {
        startViewTransition?: (callback: () => void) => ViewTransitionInstance;
    };

    if (!doc.startViewTransition) {
        updateDOM();
        return;
    }

    // If another transition is already active, just apply the DOM change instantly.
    // The browser cannot run two document-level view transitions at the same time.
    if (transitionLock) {
        updateDOM();
        return;
    }

    transitionLock = true;

    const transition = doc.startViewTransition(() => {
        flushSync(() => {
            updateDOM();
        });
    });

    let cleanup: (() => void) | void;

    transition.ready
        .then(() => {
            cleanup = onReady?.(transition);
        })
        .catch(() => {
            // Transition was skipped before it became ready — nothing to animate.
        });

    const release = () => {
        transitionLock = false;
        if (typeof cleanup === 'function') {
            cleanup();
        }
    };

    transition.finished.then(release).catch(release);
}