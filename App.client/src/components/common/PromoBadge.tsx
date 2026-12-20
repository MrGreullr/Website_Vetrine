import React from 'react';
import { Sparkles } from 'lucide-react';

export interface PromoBadgeProps {
    text: string;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
    showIcon?: boolean;
}

/**
 * PromoBadge — Theme-adaptive luxury jewel badge for special offers and promotions.
 * Uses CSS variables (--primary / --surface-floating) for high-contrast parity across presets.
 */
export const PromoBadge: React.FC<PromoBadgeProps> = ({
    text,
    size = 'md',
    className = '',
    showIcon = true,
}) => {
    const sizeClasses = {
        sm: 'px-2.5 py-0.5 text-[10px] gap-1.5',
        md: 'px-3.5 py-1 text-[11px] sm:text-xs gap-2',
        lg: 'px-4 py-1.5 text-xs sm:text-sm gap-2.5',
    }[size];

    const iconSizes = {
        sm: 'w-3 h-3',
        md: 'w-3.5 h-3.5',
        lg: 'w-4 h-4',
    }[size];

    return (
        <span
            role="status"
            aria-label={text}
            className={`relative inline-flex items-center font-mono font-bold uppercase tracking-wider bg-zinc-950/90 text-primary border border-primary/50 shadow-glow backdrop-blur-md rounded-full overflow-hidden select-none transition-transform duration-300 hover:scale-[1.02] ${sizeClasses} ${className}`}
        >
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -top-1 -bottom-1 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-luxury-shimmer"
            />
            {showIcon && (
                <Sparkles
                    className={`${iconSizes} text-primary shrink-0 animate-pulse`}
                    aria-hidden="true"
                />
            )}
            <span className="relative z-10 truncate font-semibold text-white">
                {text}
            </span>
        </span>
    );
};

export default PromoBadge;
