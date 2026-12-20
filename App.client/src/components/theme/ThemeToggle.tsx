import React from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/features/theme/ThemeProvider';
import { Sun, Moon, Laptop } from 'lucide-react';

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'segmented';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', variant = 'icon' }) => {
  const { t } = useTranslation();
  const { mode, resolvedMode, toggleMode, setMode } = useTheme();

  if (variant === 'segmented') {
    return (
      <div className={`inline-flex items-center gap-1 bg-surface-raised p-1 rounded-xl border border-border/60 ${className}`}>
        <button
          type="button"
          onClick={() => setMode('light')}
          title={t('themeToggle.light')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === 'light'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-text-caption hover:text-text-heading hover:bg-surface/50'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          <span>{t('themeToggle.lightLabel', 'Light')}</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('dark')}
          title={t('themeToggle.dark')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === 'dark'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-text-caption hover:text-text-heading hover:bg-surface/50'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          <span>{t('themeToggle.darkLabel', 'Dark')}</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('system')}
          title={t('themeToggle.system')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === 'system'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-text-caption hover:text-text-heading hover:bg-surface/50'
          }`}
        >
          <Laptop className="w-3.5 h-3.5" />
          <span>{t('themeToggle.systemLabel', 'System')}</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleMode}
      title={resolvedMode === 'dark' ? t('themeToggle.light') : t('themeToggle.dark')}
      aria-label={t('themeToggle.ariaLabel')}
      className={`relative w-9 h-9 rounded-lg flex items-center justify-center border border-border/50 bg-surface/60 hover:bg-surface-raised text-text-caption hover:text-text-heading transition-all active:scale-95 cursor-pointer ${className}`}
    >
      {resolvedMode === 'dark' ? (
        <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-90 duration-300" />
      ) : (
        <Moon className="w-4 h-4 text-sky-500 animate-in spin-in-90 duration-300" />
      )}
    </button>
  );
};

export default ThemeToggle;
