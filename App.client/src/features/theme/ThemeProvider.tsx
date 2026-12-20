import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { THEME_PRESETS, type ThemePresetId, type ThemePreset, type ThemeColorTokens } from './themePresets';
import axios from 'axios';

export type ColorMode = 'dark' | 'light' | 'system';
export type ShadowStyle = 'subtle' | 'layered' | 'pronounced';

export interface ThemeOverrides {
  primary: string | null;
  secondary: string | null;
  background: string | null;
  card: string | null;
  text: string | null;
  border: string | null;
  highlight: string | null;
  shadowStyle: ShadowStyle;
  shadowGlow: string | null;
}

export interface OwnerThemeSettingsPayload {
  activePreset?: string;
  defaultMode?: string;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  fontFamily?: string;
  backgroundColor?: string | null;
  cardColor?: string | null;
  textColor?: string | null;
  borderColor?: string | null;
  highlightColor?: string | null;
  shadowStyle?: string;
  shadowGlow?: string | null;
  radius?: string;
}

interface ThemeSettingsState {
  preset: ThemePresetId;
  mode: ColorMode;
  resolvedMode: 'dark' | 'light';
  overrides: ThemeOverrides;
  fontFamily: string;
  setPreset: (preset: ThemePresetId) => void;
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
  setOverride: <K extends keyof ThemeOverrides>(key: K, value: ThemeOverrides[K]) => void;
  resetOverrides: () => void;
  // Backwards-compatible setters
  primaryOverride: string | null;
  secondaryOverride: string | null;
  setPrimaryOverride: (hex: string | null) => void;
  setSecondaryOverride: (hex: string | null) => void;
  applyOwnerSettings: (settings: OwnerThemeSettingsPayload) => void;
}

const STORAGE_ACTIVE_TOKENS = 'app_theme_tokens_active';
const STORAGE_PRESET_KEY = 'app_theme_preset';
const STORAGE_MODE_KEY = 'app_theme_mode';
const STORAGE_PRIMARY_KEY = 'app_theme_primary';
const STORAGE_SECONDARY_KEY = 'app_theme_secondary';
const STORAGE_BG_KEY = 'app_theme_background';
const STORAGE_CARD_KEY = 'app_theme_card';
const STORAGE_TEXT_KEY = 'app_theme_text';
const STORAGE_BORDER_KEY = 'app_theme_border';
const STORAGE_HIGHLIGHT_KEY = 'app_theme_highlight';
const STORAGE_SHADOW_STYLE_KEY = 'app_theme_shadow_style';
const STORAGE_SHADOW_GLOW_KEY = 'app_theme_shadow_glow';
const STORAGE_RADIUS_KEY = 'app_theme_radius';
const STORAGE_FONT_KEY = 'app_theme_font';
const STORAGE_SYNC_TS_KEY = 'app_theme_sync_ts';
const THEME_BROADCAST_CHANNEL = 'app_theme_sync';

let cachedThemePayload: Record<string, string | null | undefined> | null = null;
let inFlightThemePromise: Promise<Record<string, string | null | undefined> | null> | null = null;

export function invalidatePublicThemeCache() {
  cachedThemePayload = null;
  inFlightThemePromise = null;
}

function fetchPublicThemeMicro(force = false): Promise<Record<string, string | null | undefined> | null> {
  if (!force && cachedThemePayload) return Promise.resolve(cachedThemePayload);
  if (force) {
    cachedThemePayload = null;
    inFlightThemePromise = null;
  }
  if (!inFlightThemePromise) {
    inFlightThemePromise = axios.get('/api/public/theme', {
      headers: force ? { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } : undefined,
      params: force ? { _t: Date.now() } : undefined,
    })
      .then(res => {
        cachedThemePayload = (res.data ?? null) as Record<string, string | null | undefined> | null;
        return cachedThemePayload;
      })
      .catch(() => null)
      .finally(() => { inFlightThemePromise = null; });
  }
  return inFlightThemePromise;
}

/**
 * Estimates whether a hex color is dark (< 0.45 luminance) so custom surface colors
 * saved for dark mode do not accidentally break light mode readability when visitors toggle themes.
 */
function isDarkHexColor(hex: string | null): boolean | null {
  if (!hex || !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim())) return null;
  const clean = hex.trim().slice(1);
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.45;
}

const ThemeContext = createContext<ThemeSettingsState | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preset, setPresetState] = useState<ThemePresetId>(() => {
    const saved = localStorage.getItem(STORAGE_PRESET_KEY) as ThemePresetId;
    return saved && THEME_PRESETS[saved] ? saved : 'onyx';
  });

  const [mode, setModeState] = useState<ColorMode>(() => {
    const saved = localStorage.getItem(STORAGE_MODE_KEY) as ColorMode;
    return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'dark';
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true
  );

  const [overrides, setOverrides] = useState<ThemeOverrides>(() => ({
    primary: localStorage.getItem(STORAGE_PRIMARY_KEY) || null,
    secondary: localStorage.getItem(STORAGE_SECONDARY_KEY) || null,
    background: localStorage.getItem(STORAGE_BG_KEY) || null,
    card: localStorage.getItem(STORAGE_CARD_KEY) || null,
    text: localStorage.getItem(STORAGE_TEXT_KEY) || null,
    border: localStorage.getItem(STORAGE_BORDER_KEY) || null,
    highlight: localStorage.getItem(STORAGE_HIGHLIGHT_KEY) || null,
    shadowStyle: (localStorage.getItem(STORAGE_SHADOW_STYLE_KEY) as ShadowStyle) || 'layered',
    shadowGlow: localStorage.getItem(STORAGE_SHADOW_GLOW_KEY) || null,
  }));

  const [fontFamily, setFontFamily] = useState<string>(() => localStorage.getItem(STORAGE_FONT_KEY) || 'Figtree');
  const [radius, setRadius] = useState<string>(() => localStorage.getItem(STORAGE_RADIUS_KEY) || '0.75rem');

  // Synchronously derive resolvedMode without a secondary effect render cycle
  const resolvedMode: 'dark' | 'light' = useMemo(() => {
    if (mode === 'system') return systemPrefersDark ? 'dark' : 'light';
    return mode;
  }, [mode, systemPrefersDark]);

  // Listen to OS color-scheme changes only when visitor selects 'system'
  useEffect(() => {
    if (mode !== 'system' || typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [mode]);

  const prevTokenMapRef = useRef<Record<string, string>>({});
  const prevSerializedRef = useRef<string>('');

  // Compute and diff-apply CSS custom properties without layout thrashing
  useEffect(() => {
    const activePresetConfig: ThemePreset = THEME_PRESETS[preset] || THEME_PRESETS.onyx;
    const baseTokens: ThemeColorTokens = resolvedMode === 'dark' ? activePresetConfig.dark : activePresetConfig.light;

    const root = document.documentElement;
    if (!root.classList.contains(resolvedMode)) {
      root.classList.remove('light', 'dark');
      root.classList.add(resolvedMode);
    }
    if (root.style.colorScheme !== resolvedMode) {
      root.style.colorScheme = resolvedMode;
    }
    if (root.getAttribute('data-theme-preset') !== preset) {
      root.setAttribute('data-theme-preset', preset);
    }

    // Surface contrast safety: only apply surface overrides when compatible with resolvedMode
    const bgDark = isDarkHexColor(overrides.background);
    const applySurfaceOverrides = bgDark === null || (resolvedMode === 'dark' ? bgDark : !bgDark);

    const effectiveBackground = applySurfaceOverrides && overrides.background ? overrides.background : baseTokens.background;
    const effectiveCard = applySurfaceOverrides && overrides.card ? overrides.card : baseTokens.card;
    const effectiveSurfaceRaised = applySurfaceOverrides && overrides.card ? overrides.card : baseTokens.surfaceRaised;
    const effectiveText = applySurfaceOverrides && overrides.text ? overrides.text : baseTokens.textHeading;
    const effectiveBody = applySurfaceOverrides && overrides.text ? overrides.text : baseTokens.textBody;
    const effectiveBorder = applySurfaceOverrides && overrides.border ? overrides.border : baseTokens.border;
    const effectivePrimary = overrides.primary || baseTokens.primary;
    const effectiveSecondary = overrides.secondary || baseTokens.secondary;
    const effectiveAccent = overrides.highlight || baseTokens.accent;
    const effectiveGlow = overrides.shadowGlow || baseTokens.shadowGlow;

    let effShadowSm = baseTokens.shadowSm;
    let effShadowMd = baseTokens.shadowMd;
    let effShadowLg = baseTokens.shadowLg;

    if (overrides.shadowStyle === 'subtle') {
      effShadowSm = resolvedMode === 'dark' ? '0 1px 2px rgba(0,0,0,0.3)' : '0 1px 2px rgba(0,0,0,0.04)';
      effShadowMd = resolvedMode === 'dark' ? '0 3px 8px rgba(0,0,0,0.4)' : '0 2px 6px rgba(0,0,0,0.05)';
      effShadowLg = resolvedMode === 'dark' ? '0 8px 20px rgba(0,0,0,0.5)' : '0 6px 16px rgba(0,0,0,0.06)';
    } else if (overrides.shadowStyle === 'pronounced') {
      effShadowSm = resolvedMode === 'dark' ? '0 2px 4px rgba(0,0,0,0.5)' : '0 2px 4px rgba(0,0,0,0.08)';
      effShadowMd = resolvedMode === 'dark' ? '0 8px 24px -2px rgba(0,0,0,0.7), 0 3px 8px -1px rgba(0,0,0,0.5)' : '0 8px 20px -2px rgba(0,0,0,0.12)';
      effShadowLg = resolvedMode === 'dark' ? '0 20px 48px -4px rgba(0,0,0,0.85)' : '0 16px 36px -4px rgba(0,0,0,0.16)';
    }

    const appliedTokenMap: Record<string, string> = {
      '--background': effectiveBackground,
      '--foreground': effectiveText,
      '--card': effectiveCard,
      '--card-foreground': effectiveText,
      '--popover': effectiveCard,
      '--popover-foreground': effectiveText,
      '--muted': baseTokens.muted,
      '--muted-foreground': baseTokens.mutedForeground,
      '--surface': effectiveBackground,
      '--surface-raised': effectiveSurfaceRaised,
      '--surface-floating': baseTokens.surfaceFloating,
      '--text-heading': effectiveText,
      '--text-body': effectiveBody,
      '--text-caption': baseTokens.textCaption,
      '--primary': effectivePrimary,
      '--primary-hover': baseTokens.primaryHover,
      '--primary-foreground': baseTokens.primaryForeground,
      '--secondary': effectiveSecondary,
      '--secondary-foreground': baseTokens.secondaryForeground,
      '--accent': effectiveAccent,
      '--accent-foreground': baseTokens.accentForeground,
      '--border': effectiveBorder,
      '--border-subtle': baseTokens.borderSubtle,
      '--input': baseTokens.input,
      '--ring': effectivePrimary,
      '--radius': radius || '0.75rem',
      '--shadow-sm': effShadowSm,
      '--shadow-md': effShadowMd,
      '--shadow-lg': effShadowLg,
      '--shadow-glow': effectiveGlow,
    };

    if (fontFamily) {
      appliedTokenMap['--font-sans'] = `'${fontFamily}', 'Cairo', 'Tajawal', 'Noto Sans Arabic', sans-serif`;
    }

    const prevMap = prevTokenMapRef.current;
    let anyChanged = !root.style.getPropertyValue('--background');
    for (const [prop, val] of Object.entries(appliedTokenMap)) {
      if (prevMap[prop] !== val || !root.style.getPropertyValue(prop)) {
        root.style.setProperty(prop, val);
        prevMap[prop] = val;
        anyChanged = true;
      }
    }

    if (anyChanged) {
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', effectiveBackground);
      }

      const nextPayload = JSON.stringify({ mode: resolvedMode, tokens: appliedTokenMap });
      if (nextPayload !== prevSerializedRef.current) {
        prevSerializedRef.current = nextPayload;
        try {
          localStorage.setItem(STORAGE_ACTIVE_TOKENS, nextPayload);
          localStorage.setItem(STORAGE_PRESET_KEY, preset);
        } catch {
          // quota or private browsing
        }
      }
    }
  }, [preset, resolvedMode, overrides, fontFamily, radius]);

  const syncOverrideStorage = useCallback((next: ThemeOverrides) => {
    const syncKey = (k: string, v: string | null) => {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
    };
    syncKey(STORAGE_PRIMARY_KEY, next.primary);
    syncKey(STORAGE_SECONDARY_KEY, next.secondary);
    syncKey(STORAGE_BG_KEY, next.background);
    syncKey(STORAGE_CARD_KEY, next.card);
    syncKey(STORAGE_TEXT_KEY, next.text);
    syncKey(STORAGE_BORDER_KEY, next.border);
    syncKey(STORAGE_HIGHLIGHT_KEY, next.highlight);
    syncKey(STORAGE_SHADOW_STYLE_KEY, next.shadowStyle);
    syncKey(STORAGE_SHADOW_GLOW_KEY, next.shadowGlow);
  }, []);

  const applyThemeSnapshot = useCallback((t: OwnerThemeSettingsPayload, forceModeUpdate = false) => {
    if (t.activePreset && THEME_PRESETS[t.activePreset as ThemePresetId]) {
      setPresetState(t.activePreset as ThemePresetId);
      try { localStorage.setItem(STORAGE_PRESET_KEY, t.activePreset); } catch { /* ignore */ }
    }
    if (t.defaultMode && (forceModeUpdate || !localStorage.getItem(STORAGE_MODE_KEY))) {
      setModeState(t.defaultMode as ColorMode);
      try { localStorage.setItem(STORAGE_MODE_KEY, t.defaultMode); } catch { /* ignore */ }
    }
    if (t.fontFamily) {
      setFontFamily(t.fontFamily);
      try { localStorage.setItem(STORAGE_FONT_KEY, t.fontFamily); } catch { /* ignore */ }
    }
    if (t.radius) {
      setRadius(t.radius);
      try { localStorage.setItem(STORAGE_RADIUS_KEY, t.radius); } catch { /* ignore */ }
    }

    const nextOverrides: ThemeOverrides = {
      primary: t.primaryColor || null,
      secondary: t.secondaryColor || null,
      background: t.backgroundColor || null,
      card: t.cardColor || null,
      text: t.textColor || null,
      border: t.borderColor || null,
      highlight: t.highlightColor || null,
      shadowStyle: (t.shadowStyle as ShadowStyle) || 'layered',
      shadowGlow: t.shadowGlow || null,
    };
    setOverrides(nextOverrides);
    try { syncOverrideStorage(nextOverrides); } catch { /* ignore */ }
  }, [syncOverrideStorage]);

  // Fast theme hydration from /api/public/theme micro-endpoint + cross-tab real-time sync
  useEffect(() => {
    let isMounted = true;
    const loadThemeMicro = async (force = false) => {
      const t = await fetchPublicThemeMicro(force);
      if (!isMounted || !t) return;
      applyThemeSnapshot(t as OwnerThemeSettingsPayload, false);
    };
    void loadThemeMicro(false);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(THEME_BROADCAST_CHANNEL);
        channel.onmessage = (event) => {
          const data = event.data as { type?: string; payload?: OwnerThemeSettingsPayload } | undefined;
          if (data?.type === 'owner-theme-updated' && data.payload && isMounted) {
            invalidatePublicThemeCache();
            applyThemeSnapshot(data.payload, true);
          }
        };
      } catch {
        channel = null;
      }
    }

    const handleStorage = (e: StorageEvent) => {
      if (!isMounted || !e.key) return;
      if (e.key === STORAGE_SYNC_TS_KEY) {
        void loadThemeMicro(true);
        return;
      }
      if (e.key === STORAGE_MODE_KEY && e.newValue) {
        if (e.newValue === 'dark' || e.newValue === 'light' || e.newValue === 'system') {
          setModeState(e.newValue);
        }
      }
      if (e.key === STORAGE_PRESET_KEY && e.newValue && THEME_PRESETS[e.newValue as ThemePresetId]) {
        setPresetState(e.newValue as ThemePresetId);
      }
      if (e.key === STORAGE_FONT_KEY && e.newValue) {
        setFontFamily(e.newValue);
      }
      if (e.key === STORAGE_RADIUS_KEY && e.newValue) {
        setRadius(e.newValue);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && isMounted) {
        void loadThemeMicro(true);
      }
    };

    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      isMounted = false;
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, [applyThemeSnapshot]);

  const setPreset = useCallback((newPreset: ThemePresetId) => {
    if (THEME_PRESETS[newPreset]) {
      setPresetState(newPreset);
      localStorage.setItem(STORAGE_PRESET_KEY, newPreset);
    }
  }, []);

  const setMode = useCallback((newMode: ColorMode) => {
    setModeState(newMode);
    localStorage.setItem(STORAGE_MODE_KEY, newMode);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const currentlyDark = prev === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : prev === 'dark';
      const next: ColorMode = currentlyDark ? 'light' : 'dark';
      localStorage.setItem(STORAGE_MODE_KEY, next);
      return next;
    });
  }, []);

  const setOverride = useCallback(<K extends keyof ThemeOverrides>(key: K, value: ThemeOverrides[K]) => {
    setOverrides(prev => ({ ...prev, [key]: value }));
    const keyMap: Record<keyof ThemeOverrides, string> = {
      primary: STORAGE_PRIMARY_KEY,
      secondary: STORAGE_SECONDARY_KEY,
      background: STORAGE_BG_KEY,
      card: STORAGE_CARD_KEY,
      text: STORAGE_TEXT_KEY,
      border: STORAGE_BORDER_KEY,
      highlight: STORAGE_HIGHLIGHT_KEY,
      shadowStyle: STORAGE_SHADOW_STYLE_KEY,
      shadowGlow: STORAGE_SHADOW_GLOW_KEY,
    };
    const storageKey = keyMap[key];
    if (value) localStorage.setItem(storageKey, String(value));
    else localStorage.removeItem(storageKey);
  }, []);

  const resetOverrides = useCallback(() => {
    setOverrides({
      primary: null,
      secondary: null,
      background: null,
      card: null,
      text: null,
      border: null,
      highlight: null,
      shadowStyle: 'layered',
      shadowGlow: null,
    });
    localStorage.removeItem(STORAGE_PRIMARY_KEY);
    localStorage.removeItem(STORAGE_SECONDARY_KEY);
    localStorage.removeItem(STORAGE_BG_KEY);
    localStorage.removeItem(STORAGE_CARD_KEY);
    localStorage.removeItem(STORAGE_TEXT_KEY);
    localStorage.removeItem(STORAGE_BORDER_KEY);
    localStorage.removeItem(STORAGE_HIGHLIGHT_KEY);
    localStorage.removeItem(STORAGE_SHADOW_STYLE_KEY);
    localStorage.removeItem(STORAGE_SHADOW_GLOW_KEY);
  }, []);

  const setPrimaryOverride = useCallback((hex: string | null) => setOverride('primary', hex), [setOverride]);
  const setSecondaryOverride = useCallback((hex: string | null) => setOverride('secondary', hex), [setOverride]);

  const applyOwnerSettings = useCallback((settings: OwnerThemeSettingsPayload) => {
    invalidatePublicThemeCache();
    applyThemeSnapshot(settings, true);
    try {
      localStorage.setItem(STORAGE_SYNC_TS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(THEME_BROADCAST_CHANNEL);
        channel.postMessage({ type: 'owner-theme-updated', payload: settings });
        channel.close();
      } catch {
        // ignore
      }
    }
  }, [applyThemeSnapshot]);

  const contextValue = useMemo(() => ({
    preset,
    mode,
    resolvedMode,
    overrides,
    fontFamily,
    setPreset,
    setMode,
    toggleMode,
    setOverride,
    resetOverrides,
    primaryOverride: overrides.primary,
    secondaryOverride: overrides.secondary,
    setPrimaryOverride,
    setSecondaryOverride,
    applyOwnerSettings,
  }), [preset, mode, resolvedMode, overrides, fontFamily, setPreset, setMode, toggleMode, setOverride, resetOverrides, setPrimaryOverride, setSecondaryOverride, applyOwnerSettings]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeSettingsState => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
