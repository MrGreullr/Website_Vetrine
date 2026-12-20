import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { trackMetaPageView } from '@/lib/metaPixel';

/**
 * MetaPixelTracker
 * Automatically fires Meta Pixel PageView on React Router navigation in a Single-Page Application (SPA).
 */
export function MetaPixelTracker() {
    const location = useLocation();
    const isFirstRender = useRef(true);

    useEffect(() => {
        // Skip the very first render if the script in index.html already fired the initial PageView
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        // On every subsequent route transition, fire PageView
        trackMetaPageView();
    }, [location.pathname, location.search]);

    return null;
}

export default MetaPixelTracker;
