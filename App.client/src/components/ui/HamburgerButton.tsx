interface HamburgerButtonProps {
    isOpen: boolean;
    onClick: () => void;
    isVisible?: boolean;
}

export default function HamburgerButton({ isOpen, onClick, isVisible = true }: HamburgerButtonProps) {
    if (!isVisible) return null;

    return (
        <button
            onClick={onClick}
            className="p-3 rounded-xl border border-border-subtle bg-surface-inset hover:bg-state-hover text-text-caption hover:text-text-heading transition-all flex flex-col justify-center gap-[5px] w-11 h-11 focus:outline-none focus:ring-2 focus:ring-ring active:scale-95"
            aria-label="Toggle navigation drawer"
            aria-expanded={isOpen}
        >
            <span
                className={`h-[2px] w-5 bg-current rounded-full transition-all duration-300 ${isOpen ? "rotate-45 translate-y-[7px] bg-text-brand" : ""
                    }`}
            />
            <span
                className={`h-[2px] w-5 bg-current rounded-full transition-all duration-300 ${isOpen ? "opacity-0 w-0" : ""
                    }`}
            />
            <span
                className={`h-[2px] w-5 bg-current rounded-full transition-all duration-300 ${isOpen ? "-rotate-45 -translate-y-[7px] bg-text-brand" : ""
                    }`}
            />
        </button>
    );
}