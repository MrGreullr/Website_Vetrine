import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import apiClient from '@/api/axiosInterceptor';
import {
  Palette,
  Building,
  Globe,
  HardDrive,
  Shield,
  Bell,
  FileText,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sun,
  Moon,
  Laptop,
  RotateCcw,
  Sliders,
  Layers,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Check,
  Eye,
  ArrowRight,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { THEME_PRESETS, type ThemePresetId, type ThemeColorTokens } from '@/features/theme/themePresets';
import { useTheme, type ShadowStyle } from '@/features/theme/ThemeProvider';
import { MediaProviderForm } from '@/Pages/Settings/Components/MediaProviderForm';
import { SiteContentControlPanel } from '@/Pages/Settings/Components/SiteContentControlPanel';
import { invalidatePublicSettingsCache } from '@/features/settings/useSiteSettings';
import {
  ALL_SUPPORTED_LANGUAGES,
  LANGUAGE_META,
  useLanguageStore,
  type SupportedLang,
} from '@/stores/language.store';
import {
  parseEnabledLanguagesList,
  parseLogoVariants,
  type LogoVariantsMap,
} from '@/features/settings/settingsLocalization';
import { MediaSelectDialog } from '@/components/Media/MediaSelectDialog';
import { ActiveLanguageTabs } from '@/components/common/LocalizedField';

type SettingsTab = 'branding' | 'fiscal' | 'regional' | 'storage' | 'security' | 'notifications' | 'content';

interface SettingsTabGroup {
  category: string;
  items: {
    id: SettingsTab;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

export const AppSettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    preset,
    mode,
    resolvedMode,
    overrides,
    fontFamily: currentFontFamily,
    applyOwnerSettings
  } = useTheme();

  const [activeTab, setActiveTab] = useState<SettingsTab>('branding');
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // 1. Branding & Hybrid Theme Studio Local State
  const [selectedPreset, setSelectedPreset] = useState<ThemePresetId>(preset);
  const [defaultMode, setDefaultMode] = useState<string>(mode);
  const [previewResolvedMode, setPreviewResolvedMode] = useState<'dark' | 'light'>(resolvedMode);

  // Active preset reference tokens
  const activePresetConfig = THEME_PRESETS[selectedPreset] || THEME_PRESETS.onyx;
  const activeTokens: ThemeColorTokens = previewResolvedMode === 'dark' ? activePresetConfig.dark : activePresetConfig.light;

  // Color overrides state
  const [customPrimary, setCustomPrimary] = useState<string>(overrides.primary || activeTokens.primary);
  const [customSecondary, setCustomSecondary] = useState<string>(overrides.secondary || activeTokens.secondary);
  const [customBackground, setCustomBackground] = useState<string>(overrides.background || activeTokens.background);
  const [customCard, setCustomCard] = useState<string>(overrides.card || activeTokens.card);
  const [customText, setCustomText] = useState<string>(overrides.text || activeTokens.textHeading);
  const [customBorder, setCustomBorder] = useState<string>(overrides.border || activeTokens.border);
  const [customHighlight, setCustomHighlight] = useState<string>(overrides.highlight || activeTokens.accent);
  const [shadowStyle, setShadowStyle] = useState<ShadowStyle>(overrides.shadowStyle || 'layered');
  const [shadowGlow, setShadowGlow] = useState<string>(overrides.shadowGlow || activeTokens.shadowGlow);
  const [radius, setRadius] = useState<string>('0.75rem');
  const [fontFamily, setFontFamily] = useState<string>(currentFontFamily || 'Figtree');
  const [showAdvancedElevation, setShowAdvancedElevation] = useState<boolean>(false);
  const [hasCustomColorOverrides, setHasCustomColorOverrides] = useState<boolean>(
    Boolean(overrides.primary || overrides.secondary || overrides.background || overrides.card || overrides.text || overrides.border || overrides.highlight)
  );

  // 2. Company & Legal Identity
  const [company, setCompany] = useState({
    companyName: 'Enterprise Platform SPA',
    tradeName: 'Enterprise Platform',
    legalForm: 'SPA',
    rc: '16/00-0984120B22',
    nif: '002216098412085',
    nis: '092216010045231',
    articleImposition: '16010034891',
    address: '100 Enterprise Way, Suite 500, Technology Park',
    postalCode: '16311',
    telephone: '+1 (555) 000-0000',
    email: 'contact@example.com',
    website: 'https://example.com',
    logoUrl: '/logo.svg',
    logoVariantsJson: '{}' as string | null,
  });

  const [logoVariants, setLogoVariants] = useState<LogoVariantsMap>({});
  const [logoMediaTarget, setLogoMediaTarget] = useState<{
    lang: SupportedLang | 'default';
    mode: 'light' | 'dark';
  } | null>(null);
  const enabledAppLanguages = useLanguageStore((s) => s.enabledLanguages);
  const currentUiLanguage = useLanguageStore((s) => s.language);
  const [logoEditLang, setLogoEditLang] = useState<SupportedLang>(() =>
    enabledAppLanguages.includes(currentUiLanguage) ? currentUiLanguage : (enabledAppLanguages[0] || 'en')
  );
  const safeLogoEditLang: SupportedLang = enabledAppLanguages.includes(logoEditLang)
    ? logoEditLang
    : (enabledAppLanguages[0] || 'en');

  // 3. Regional Settings
  const [regional, setRegional] = useState({
    language: 'en',
    currency: 'USD',
    currencyDisplay: 'code',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    timezone: 'UTC',
    enabledLanguages: [...ALL_SUPPORTED_LANGUAGES] as SupportedLang[],
  });

  // 4. Security Policies
  const [security, setSecurity] = useState({
    sessionTimeoutMinutes: 30,
    passwordExpiryDays: 90,
    enforceMfa: false,
    maxFailedAttempts: 5,
    ipWhitelist: '',
    allowPublicRegistrations: false,
  });

  // 5. Notifications
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    smtpHost: 'smtp.example.com',
    smtpPort: 587,
    smtpUser: 'notifications@example.com',
    smtpSenderName: 'Enterprise Notifications',
    enableSms: false,
    notifyOnInquiry: true,
    notifyOnSecurityAlert: true,
  });

  // Synchronize previewResolvedMode with mode changes
  useEffect(() => {
    if (defaultMode === 'system') {
      setPreviewResolvedMode(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } else {
      setPreviewResolvedMode(defaultMode as 'dark' | 'light');
    }
  }, [defaultMode]);

  // Fetch all settings from backend on mount
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const [themeRes, compRes, regRes, secRes, notifRes] = await Promise.allSettled([
          apiClient.get('/settings/theme'),
          apiClient.get('/settings/company-profile'),
          apiClient.get('/settings/regional'),
          apiClient.get('/settings/security-policies'),
          apiClient.get('/settings/notifications'),
        ]);

        if (themeRes.status === 'fulfilled' && themeRes.value.data) {
          const t = themeRes.value.data;
          const loadedPreset = (t.activePreset && THEME_PRESETS[t.activePreset as ThemePresetId])
            ? (t.activePreset as ThemePresetId)
            : 'onyx';
          setSelectedPreset(loadedPreset);
          if (t.defaultMode) setDefaultMode(t.defaultMode);

          const resolvedPreviewMode = t.defaultMode === 'light' ? 'light' : 'dark';
          const fallbackTokens = THEME_PRESETS[loadedPreset][resolvedPreviewMode];

          const hasAnyOverride = Boolean(
            t.primaryColor || t.secondaryColor || t.backgroundColor || t.cardColor || t.textColor || t.borderColor || t.highlightColor
          );
          setHasCustomColorOverrides(hasAnyOverride);

          setCustomPrimary(t.primaryColor || fallbackTokens.primary);
          setCustomSecondary(t.secondaryColor || fallbackTokens.secondary);
          setCustomBackground(t.backgroundColor || fallbackTokens.background);
          setCustomCard(t.cardColor || fallbackTokens.card);
          setCustomText(t.textColor || fallbackTokens.textHeading);
          setCustomBorder(t.borderColor || fallbackTokens.border);
          setCustomHighlight(t.highlightColor || fallbackTokens.accent);
          if (t.shadowStyle) setShadowStyle(t.shadowStyle as ShadowStyle);
          setShadowGlow(t.shadowGlow || fallbackTokens.shadowGlow);
          if (t.radius) setRadius(t.radius);
          if (t.fontFamily) setFontFamily(t.fontFamily);
        }

        if (compRes.status === 'fulfilled' && compRes.value.data) {
          setCompany((prev) => ({ ...prev, ...compRes.value.data }));
          setLogoVariants(parseLogoVariants(compRes.value.data.logoVariantsJson));
        }

        if (regRes.status === 'fulfilled' && regRes.value.data) {
          const r = regRes.value.data;
          const safeEnabled = Array.isArray(r.enabledLanguages) && r.enabledLanguages.length > 0
            ? parseEnabledLanguagesList(r.enabledLanguages.join(','))
            : [...ALL_SUPPORTED_LANGUAGES];
          const safeDefault = safeEnabled.includes(r.language) ? r.language : safeEnabled[0];
          setRegional((prev) => ({
            ...prev,
            ...r,
            enabledLanguages: safeEnabled,
            language: safeDefault,
          }));
        }

        if (secRes.status === 'fulfilled' && secRes.value.data) {
          setSecurity((prev) => ({ ...prev, ...secRes.value.data }));
        }

        if (notifRes.status === 'fulfilled' && notifRes.value.data) {
          setNotifications((prev) => ({ ...prev, ...notifRes.value.data }));
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // Update token defaults when preset is clicked (clears overrides so both Light & Dark modes work)
  const handleSelectPreset = (presetKey: ThemePresetId) => {
    setSelectedPreset(presetKey);
    setHasCustomColorOverrides(false);
    const targetPreset = THEME_PRESETS[presetKey] || THEME_PRESETS.onyx;
    const tokens = previewResolvedMode === 'dark' ? targetPreset.dark : targetPreset.light;
    setCustomPrimary(tokens.primary);
    setCustomSecondary(tokens.secondary);
    setCustomBackground(tokens.background);
    setCustomCard(tokens.card);
    setCustomText(tokens.textHeading);
    setCustomBorder(tokens.border);
    setCustomHighlight(tokens.accent);
    setShadowGlow(tokens.shadowGlow);
  };

  // Reset entire palette back to preset factory values
  const handleResetToPresetDefaults = () => {
    setHasCustomColorOverrides(false);
    const targetPreset = THEME_PRESETS[selectedPreset] || THEME_PRESETS.onyx;
    const tokens = previewResolvedMode === 'dark' ? targetPreset.dark : targetPreset.light;
    setCustomPrimary(tokens.primary);
    setCustomSecondary(tokens.secondary);
    setCustomBackground(tokens.background);
    setCustomCard(tokens.card);
    setCustomText(tokens.textHeading);
    setCustomBorder(tokens.border);
    setCustomHighlight(tokens.accent);
    setShadowGlow(tokens.shadowGlow);
    setShadowStyle('layered');
    setRadius('0.75rem');
  };

  const handleToggleLanguage = (code: SupportedLang) => {
    setRegional((prev) => {
      const exists = prev.enabledLanguages.includes(code);
      if (exists && prev.enabledLanguages.length <= 1) {
        return prev;
      }
      const nextEnabled = exists
        ? prev.enabledLanguages.filter((l) => l !== code)
        : ALL_SUPPORTED_LANGUAGES.filter((l) => l === code || prev.enabledLanguages.includes(l));
      const nextDefault = nextEnabled.includes(prev.language as SupportedLang)
        ? prev.language
        : nextEnabled[0];
      return {
        ...prev,
        enabledLanguages: nextEnabled,
        language: nextDefault,
      };
    });
  };

  const updateLogoVariant = (
    langKey: SupportedLang | 'default',
    modeKey: 'light' | 'dark',
    value: string
  ) => {
    setLogoVariants((prev) => ({
      ...prev,
      [langKey]: {
        ...(prev[langKey] || {}),
        [modeKey]: value,
      },
    }));
  };

  // Global Save Handler
  const handleSave = async () => {
    setLoading(true);
    setSaveSuccess(null);
    setSaveError(null);

    try {
      if (activeTab === 'branding') {
        const payload = {
          activePreset: selectedPreset,
          defaultMode,
          primaryColor: hasCustomColorOverrides ? customPrimary : '',
          secondaryColor: hasCustomColorOverrides ? customSecondary : '',
          backgroundColor: hasCustomColorOverrides ? customBackground : null,
          cardColor: hasCustomColorOverrides ? customCard : null,
          textColor: hasCustomColorOverrides ? customText : null,
          borderColor: hasCustomColorOverrides ? customBorder : null,
          highlightColor: hasCustomColorOverrides ? customHighlight : null,
          shadowStyle,
          shadowGlow: hasCustomColorOverrides ? shadowGlow : null,
          radius,
          fontFamily,
        };

        const serializedLogoVariants = JSON.stringify(logoVariants);
        const updatedCompany = {
          ...company,
          logoVariantsJson: serializedLogoVariants,
        };

        await Promise.all([
          apiClient.put('/settings/theme', payload),
          apiClient.put('/settings/company-profile', updatedCompany),
        ]);
        setCompany(updatedCompany);

        // Apply immediately to local theme context & DOM
        applyOwnerSettings(payload);
        invalidatePublicSettingsCache();
      } else if (activeTab === 'fiscal') {
        const updatedCompany = {
          ...company,
          logoVariantsJson: JSON.stringify(logoVariants),
        };
        await apiClient.put('/settings/company-profile', updatedCompany);
        invalidatePublicSettingsCache();
      } else if (activeTab === 'regional') {
        await apiClient.put('/settings/regional', regional);
        useLanguageStore.getState().setLanguagePolicy(regional.enabledLanguages, regional.language);
        invalidatePublicSettingsCache();
      } else if (activeTab === 'security') {
        await apiClient.put('/settings/security-policies', security);
      } else if (activeTab === 'notifications') {
        await apiClient.put('/settings/notifications', notifications);
      }

      setSaveSuccess(t(`adminSettings.messages.${activeTab === 'branding' ? 'themeSaved' : activeTab === 'fiscal' ? 'fiscalSaved' : activeTab === 'regional' ? 'regionalSaved' : activeTab === 'security' ? 'securitySaved' : 'notificationsSaved'}`));
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err: any) {
      console.error('Save error:', err);
      setSaveError(err.response?.data?.message || t('adminSettings.messages.saveError'));
      setTimeout(() => setSaveError(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  // Enterprise Left Rail Categories
  const tabGroups: SettingsTabGroup[] = [
    {
      category: t('adminSettings.categories.appearance'),
      items: [
        {
          id: 'branding',
          label: t('adminSettings.tabs.branding.label'),
          description: t('adminSettings.tabs.branding.desc'),
          icon: Palette,
        },
        {
          id: 'fiscal',
          label: t('adminSettings.tabs.fiscal.label'),
          description: t('adminSettings.tabs.fiscal.desc'),
          icon: Building,
        },
        {
          id: 'regional',
          label: t('adminSettings.tabs.regional.label'),
          description: t('adminSettings.tabs.regional.desc'),
          icon: Globe,
        },
      ],
    },
    {
      category: t('adminSettings.categories.governance'),
      items: [
        {
          id: 'security',
          label: t('adminSettings.tabs.security.label'),
          description: t('adminSettings.tabs.security.desc'),
          icon: Shield,
        },
        {
          id: 'storage',
          label: t('adminSettings.tabs.storage.label'),
          description: t('adminSettings.tabs.storage.desc'),
          icon: HardDrive,
        },
        {
          id: 'notifications',
          label: t('adminSettings.tabs.notifications.label'),
          description: t('adminSettings.tabs.notifications.desc'),
          icon: Bell,
        },
      ],
    },
    {
      category: t('adminSettings.categories.publicVitrine'),
      items: [
        {
          id: 'content',
          label: t('adminSettings.tabs.content.label'),
          description: t('adminSettings.tabs.content.desc'),
          icon: FileText,
        },
      ],
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider mb-1 font-mono">
            <Sliders className="w-4 h-4" />
            <span>{t('adminSettings.headerEyebrow')}</span>
          </div>
          <h1 className="text-2xl font-bold text-text-heading">{t('adminSettings.headerTitle')}</h1>
          <p className="text-xs text-text-caption mt-1">
            {t('adminSettings.headerSubtitle')}
          </p>
        </div>

        {activeTab !== 'storage' && activeTab !== 'content' && (
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shadow-md shadow-primary/20 hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{t('adminSettings.saveChanges')}</span>
          </button>
        )}
      </div>

      {/* Global Status Notifications */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2.5 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}
      {saveError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2.5 animate-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* Master-Detail Split Layout (Stacks below xl so 1024px laptops & tablets never squeeze studio controls) */}
      <div className="flex flex-col xl:flex-row items-start gap-5 xl:gap-8">
        {/* NAVIGATION HUB */}
        <aside className="w-full xl:w-72 shrink-0 space-y-4">
          <div className="bg-card border border-border/50 rounded-2xl p-2.5 sm:p-3 shadow-sm space-y-3 xl:space-y-5">
            {tabGroups.map((group) => (
              <div key={group.category} className="space-y-1.5">
                <div className="px-2 sm:px-3 text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-text-caption font-bold">
                  {group.category}
                </div>
                <div className="flex flex-wrap xl:flex-col gap-1.5 xl:gap-1">
                  {group.items.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 min-w-[140px] xl:flex-none xl:w-full flex items-center xl:items-start gap-2.5 xl:gap-3 p-2.5 rounded-xl text-start transition-all cursor-pointer group ${
                          isActive
                            ? 'bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/25'
                            : 'text-text-caption hover:text-text-heading hover:bg-surface-raised border border-border/30 xl:border-transparent'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 xl:mt-0.5 ${isActive ? 'text-primary-foreground' : 'text-primary'}`} />
                        <div className="min-w-0 flex-1">
                          <div className={`text-xs truncate ${isActive ? 'font-bold text-primary-foreground' : 'font-semibold text-text-heading'}`}>
                            {tab.label}
                          </div>
                          <div className={`hidden xl:block text-[10px] truncate mt-0.5 ${isActive ? 'text-primary-foreground/80' : 'text-text-caption'}`}>
                            {tab.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Platform Info Box */}
          <div className="hidden xl:block p-4 rounded-2xl border border-border/40 bg-surface text-xs space-y-2">
            <div className="flex items-center gap-2 text-primary font-bold text-[11px]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('adminSettings.hydrationTitle')}</span>
            </div>
            <p className="text-[11px] text-text-caption leading-relaxed">
              {t('adminSettings.hydrationDesc')}
            </p>
          </div>
        </aside>

        {/* RIGHT DETAIL AREA: Container-query aware tab workspace */}
        <main className="flex-1 w-full min-w-0 @container">
          {/* TAB 1: BRANDING & THEME STUDIO */}
          {activeTab === 'branding' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 @[900px]:grid-cols-3 gap-6">
                {/* Left/Center Column: Studio Controls */}
                <div className="@[900px]:col-span-2 space-y-6 min-w-0">
                  {/* Presets Selection */}
                  <div className="bg-card border border-border/50 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-text-heading">{t('adminSettings.branding.presetsTitle')}</h3>
                        <p className="text-xs text-text-caption mt-0.5">
                          {t('adminSettings.branding.presetsSubtitle')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetToPresetDefaults}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/60 text-[11px] font-semibold text-text-caption hover:text-text-heading hover:bg-surface transition-all cursor-pointer"
                        title={t('adminSettings.branding.resetTooltip')}
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{t('adminSettings.branding.resetPresets')}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-3.5">
                      {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((presetKey) => {
                        const p = THEME_PRESETS[presetKey];
                        const isSelected = selectedPreset === presetKey;
                        const pTokens = previewResolvedMode === 'dark' ? p.dark : p.light;
                        return (
                          <div
                            key={presetKey}
                            onClick={() => handleSelectPreset(presetKey)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer group ${
                              isSelected
                                ? 'border-primary ring-2 ring-primary/30 bg-surface-raised shadow-md'
                                : 'border-border/60 bg-surface hover:border-primary/50'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-text-heading">{p.name}</span>
                              {isSelected && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" />
                                  {t('adminSettings.branding.activeBadge')}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-text-caption line-clamp-2 mb-3">
                              {t(`adminSettings.presets.${presetKey}Desc`, p.description)}
                            </p>

                            {/* Color Preview Swatch Strip */}
                            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-black/20 border border-white/5">
                              <div className="w-5 h-5 rounded-md border border-white/20 shadow-inner" style={{ backgroundColor: pTokens.background }} title={t('adminSettings.branding.swatchBg')} />
                              <div className="w-5 h-5 rounded-md border border-white/20 shadow-inner" style={{ backgroundColor: pTokens.card }} title={t('adminSettings.branding.swatchCard')} />
                              <div className="w-5 h-5 rounded-md border border-white/20 shadow-inner" style={{ backgroundColor: pTokens.primary }} title={t('adminSettings.branding.swatchPrimary')} />
                              <div className="w-5 h-5 rounded-md border border-white/20 shadow-inner" style={{ backgroundColor: pTokens.secondary }} title={t('adminSettings.branding.swatchSecondary')} />
                              <div className="w-5 h-5 rounded-md border border-white/20 shadow-inner" style={{ backgroundColor: pTokens.border }} title={t('adminSettings.branding.swatchBorder')} />
                              <div className="w-5 h-5 rounded-md border border-white/20 shadow-inner" style={{ backgroundColor: pTokens.accent }} title={t('adminSettings.branding.swatchAccent')} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Core Palette Studio */}
                  <div className="bg-card border border-border/50 rounded-2xl p-5 shadow-sm space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/30 pb-4">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-text-heading font-mono">
                          {t('adminSettings.branding.paletteTitle')}
                        </h4>
                        <p className="text-xs text-text-caption mt-0.5">
                          {t('adminSettings.branding.paletteSubtitle')}
                        </p>
                      </div>

                      {/* Default Mode Selector */}
                      <div className="flex items-center gap-1 p-1 bg-surface rounded-xl border border-border/50">
                        {[
                          { id: 'dark', label: t('adminSettings.branding.modeDark'), icon: Moon },
                          { id: 'light', label: t('adminSettings.branding.modeLight'), icon: Sun },
                          { id: 'system', label: t('adminSettings.branding.modeSystem'), icon: Laptop },
                        ].map((m) => {
                          const Icon = m.icon;
                          const active = defaultMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setDefaultMode(m.id)}
                              className={`flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                active
                                  ? 'bg-primary text-primary-foreground shadow-sm'
                                  : 'text-text-caption hover:text-text-heading'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{m.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Color Inputs Grid */}
                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
                      {/* Canvas Background */}
                      <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorCanvas')}</label>
                          <span className="text-[10px] font-mono text-text-caption">{customBackground}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customBackground}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomBackground(e.target.value); }}
                            className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={customBackground}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomBackground(e.target.value); }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                          />
                        </div>
                      </div>

                      {/* Card Surface */}
                      <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorCard')}</label>
                          <span className="text-[10px] font-mono text-text-caption">{customCard}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customCard}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomCard(e.target.value); }}
                            className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={customCard}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomCard(e.target.value); }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                          />
                        </div>
                      </div>

                      {/* Primary Brand */}
                      <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorPrimary')}</label>
                          <span className="text-[10px] font-mono text-text-caption">{customPrimary}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customPrimary}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomPrimary(e.target.value); }}
                            className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={customPrimary}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomPrimary(e.target.value); }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                          />
                        </div>
                      </div>

                      {/* Secondary Accent */}
                      <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorSecondary')}</label>
                          <span className="text-[10px] font-mono text-text-caption">{customSecondary}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customSecondary}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomSecondary(e.target.value); }}
                            className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={customSecondary}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomSecondary(e.target.value); }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                          />
                        </div>
                      </div>

                      {/* Text Heading */}
                      <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorText')}</label>
                          <span className="text-[10px] font-mono text-text-caption">{customText}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customText}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomText(e.target.value); }}
                            className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={customText}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomText(e.target.value); }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                          />
                        </div>
                      </div>

                      {/* Structural Border */}
                      <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorBorder')}</label>
                          <span className="text-[10px] font-mono text-text-caption">{customBorder}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={customBorder}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomBorder(e.target.value); }}
                            className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={customBorder}
                            onChange={(e) => { setHasCustomColorOverrides(true); setCustomBorder(e.target.value); }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Advanced Elevation, Shadows & Typography Studio */}
                  <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedElevation(!showAdvancedElevation)}
                      className="w-full flex items-center justify-between p-4 sm:p-5 text-start hover:bg-surface-raised transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-primary/10 text-primary">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-text-heading font-mono">
                            {t('adminSettings.branding.advancedTitle')}
                          </h4>
                          <p className="text-xs text-text-caption mt-0.5">
                            {t('adminSettings.branding.advancedSubtitle')}
                          </p>
                        </div>
                      </div>
                      {showAdvancedElevation ? (
                        <ChevronUp className="w-5 h-5 text-text-caption" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-text-caption" />
                      )}
                    </button>

                    {showAdvancedElevation && (
                      <div className="p-5 border-t border-border/30 bg-surface/40 space-y-5 animate-in slide-in-from-top-2">
                        <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
                          {/* Accent / Highlight */}
                          <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                            <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.colorHighlight')}</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={customHighlight}
                                onChange={(e) => setCustomHighlight(e.target.value)}
                                className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                              />
                              <input
                                type="text"
                                value={customHighlight}
                                onChange={(e) => setCustomHighlight(e.target.value)}
                                className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                              />
                            </div>
                          </div>

                          {/* Shadow Glow */}
                          <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                            <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.shadowGlow')}</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={shadowGlow.startsWith('#') ? shadowGlow : '#D4AF37'}
                                onChange={(e) => setShadowGlow(e.target.value)}
                                className="w-9 h-9 rounded-lg border border-border/60 p-0.5 bg-transparent cursor-pointer shrink-0"
                              />
                              <input
                                type="text"
                                value={shadowGlow}
                                onChange={(e) => setShadowGlow(e.target.value)}
                                className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-card text-xs font-mono text-text-heading"
                              />
                            </div>
                          </div>

                          {/* Shadow Intensity Profile */}
                          <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                            <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.shadowProfile')}</label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { id: 'subtle', label: t('adminSettings.branding.shadowSubtle') },
                                { id: 'layered', label: t('adminSettings.branding.shadowLayered') },
                                { id: 'pronounced', label: t('adminSettings.branding.shadowPronounced') },
                              ].map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => setShadowStyle(s.id as ShadowStyle)}
                                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${
                                    shadowStyle === s.id
                                      ? 'bg-primary text-primary-foreground shadow-sm'
                                      : 'border border-border/60 bg-card text-text-caption hover:text-text-heading'
                                  }`}
                                >
                                  {s.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Corner Radius */}
                          <div className="p-3 rounded-xl border border-border/50 bg-surface space-y-2">
                            <label className="text-xs font-semibold text-text-heading">{t('adminSettings.branding.borderRadius')}</label>
                            <select
                              value={radius}
                              onChange={(e) => setRadius(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-border/60 bg-card text-xs text-text-heading font-mono"
                            >
                              <option value="0.375rem">{t('adminSettings.branding.radiusOptions.compact')}</option>
                              <option value="0.5rem">{t('adminSettings.branding.radiusOptions.standard')}</option>
                              <option value="0.75rem">{t('adminSettings.branding.radiusOptions.elegant')}</option>
                              <option value="1rem">{t('adminSettings.branding.radiusOptions.soft')}</option>
                              <option value="1.5rem">{t('adminSettings.branding.radiusOptions.rounded')}</option>
                            </select>
                          </div>
                        </div>

                        {/* Typography Selector */}
                        <div className="pt-2">
                          <label className="block text-xs font-semibold text-text-heading mb-1.5">
                            {t('adminSettings.branding.fontTitle')}
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              { id: 'Figtree', name: 'Figtree', desc: t('adminSettings.branding.fonts.figtree') },
                              { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', desc: t('adminSettings.branding.fonts.jakarta') },
                              { id: 'Inter', name: 'Inter', desc: t('adminSettings.branding.fonts.inter') },
                            ].map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => setFontFamily(f.id)}
                                className={`p-3 rounded-xl border text-start transition-all cursor-pointer ${
                                  fontFamily === f.id
                                    ? 'border-primary ring-2 ring-primary/30 bg-surface-raised font-bold text-text-heading'
                                    : 'border-border/60 bg-surface text-text-caption hover:text-text-heading'
                                }`}
                              >
                                <div className="text-xs font-bold text-text-heading">{f.name}</div>
                                <div className="text-[10px] text-text-caption mt-0.5">{f.desc}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Multilingual & Theme Logo Variants Matrix */}
                  <div className="bg-card border border-border/50 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/40 pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-text-heading flex items-center gap-2">
                          <ImageIcon className="w-4 h-4 text-primary shrink-0" />
                          <span>{t('adminSettings.branding.logosTitle')}</span>
                        </h3>
                        <p className="text-xs text-text-caption mt-0.5">
                          {t('adminSettings.branding.logosSubtitle')}
                        </p>
                      </div>
                      <ActiveLanguageTabs
                        activeLang={safeLogoEditLang}
                        onChange={setLogoEditLang}
                        compact
                        hasValueForLang={(code) =>
                          Boolean(logoVariants[code]?.light?.trim() || logoVariants[code]?.dark?.trim())
                        }
                      />
                    </div>

                    <div className="space-y-3">
                      {(['default', safeLogoEditLang] as const).map((langKey) => {
                        const isGlobal = langKey === 'default';
                        const title = isGlobal
                          ? t('adminSettings.branding.logoDefaultFallback')
                          : `${LANGUAGE_META[langKey].nativeLabel} (${LANGUAGE_META[langKey].shortLabel})`;
                        const entry = logoVariants[langKey] || {};

                        return (
                          <div
                            key={langKey}
                            dir={isGlobal ? undefined : LANGUAGE_META[langKey].dir}
                            className="p-3.5 rounded-xl bg-surface-sunken/50 border border-border/50 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-text-heading">{title}</span>
                              {!isGlobal && (
                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-surface border border-border/60 text-text-caption">
                                  {LANGUAGE_META[langKey].dir}
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                              {(['dark', 'light'] as const).map((themeMode) => {
                                const val = entry[themeMode] || '';
                                const fallbackSrc = themeMode === 'light' ? '/logo-light.svg' : '/logo.svg';
                                return (
                                  <div key={themeMode} className="space-y-1.5 min-w-0">
                                    <div className="flex items-center justify-between text-[11px] font-semibold text-text-caption">
                                      <span className="flex items-center gap-1">
                                        {themeMode === 'dark' ? (
                                          <Moon className="w-3 h-3 text-primary" />
                                        ) : (
                                          <Sun className="w-3 h-3 text-amber-500" />
                                        )}
                                        {themeMode === 'dark' ? t('adminSettings.branding.logoDarkMode') : t('adminSettings.branding.logoLightMode')}
                                      </span>
                                      {val && (
                                        <button
                                          type="button"
                                          onClick={() => updateLogoVariant(langKey, themeMode, '')}
                                          className="text-[10px] text-rose-500 hover:underline cursor-pointer flex items-center gap-0.5"
                                        >
                                          <X className="w-3 h-3" /> {t('adminSettings.branding.clearLogo')}
                                        </button>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 min-w-0">
                                      <div
                                        className={`w-14 h-9 rounded-lg border border-border/60 shrink-0 flex items-center justify-center p-1 overflow-hidden ${
                                          themeMode === 'dark' ? 'bg-slate-900' : 'bg-slate-100'
                                        }`}
                                      >
                                        <img
                                          src={val || fallbackSrc}
                                          alt={`${title} ${themeMode}`}
                                          className="max-w-full max-h-full object-contain"
                                          onError={(e) => {
                                            e.currentTarget.src = fallbackSrc;
                                          }}
                                        />
                                      </div>
                                      <input
                                        type="text"
                                        value={val}
                                        onChange={(e) => updateLogoVariant(langKey, themeMode, e.target.value)}
                                        placeholder={fallbackSrc}
                                        className="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg border border-border/60 bg-surface text-xs text-text-heading font-mono"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => setLogoMediaTarget({ lang: langKey, mode: themeMode })}
                                        title={t('adminSettings.branding.pickMediaTooltip')}
                                        className="p-2 rounded-lg border border-border/60 bg-surface hover:bg-surface-floating text-text-heading transition-colors shrink-0 cursor-pointer"
                                      >
                                        <ImageIcon className="w-3.5 h-3.5 text-primary" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Sticky Live Interactive Preview Card */}
                <div className="@[900px]:col-span-1 space-y-4 min-w-0">
                  <div className="sticky top-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-caption font-mono">
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span>{t('adminSettings.branding.previewHeader')}</span>
                      </div>
                      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface border border-border/50">
                        <button
                          type="button"
                          onClick={() => setPreviewResolvedMode('dark')}
                          className={`p-1.5 rounded-md text-xs cursor-pointer ${
                            previewResolvedMode === 'dark' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-text-caption'
                          }`}
                          title={t('adminSettings.branding.previewDarkTooltip')}
                        >
                          <Moon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewResolvedMode('light')}
                          className={`p-1.5 rounded-md text-xs cursor-pointer ${
                            previewResolvedMode === 'light' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-text-caption'
                          }`}
                          title={t('adminSettings.branding.previewLightTooltip')}
                        >
                          <Sun className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Canvas simulation container */}
                    {(() => {
                      const activePreviewPreset = THEME_PRESETS[selectedPreset] || THEME_PRESETS.onyx;
                      const modeTokens = previewResolvedMode === 'dark' ? activePreviewPreset.dark : activePreviewPreset.light;
                      const previewColors = hasCustomColorOverrides
                        ? {
                            primary: customPrimary,
                            secondary: customSecondary,
                            background: customBackground,
                            card: customCard,
                            textHeading: customText,
                            border: customBorder,
                            accent: customHighlight,
                            shadowGlow,
                          }
                        : modeTokens;
                      const pillAccent = previewResolvedMode === 'dark' ? previewColors.primary : previewColors.secondary;

                      return (
                        <div
                          className="p-5 rounded-3xl border transition-all duration-300 relative overflow-hidden space-y-4 shadow-xl"
                          style={{
                            backgroundColor: previewColors.background,
                            borderColor: previewColors.border,
                            fontFamily: fontFamily,
                          }}
                        >
                          <div
                            className="flex items-center justify-between text-[11px] font-mono pb-1"
                            style={{ color: previewColors.textHeading, opacity: 0.72 }}
                          >
                            <span>{t('adminSettings.branding.simCanvas')}</span>
                            <span className="uppercase">{previewResolvedMode === 'dark' ? t('adminSettings.branding.modeDark', 'Dark') : t('adminSettings.branding.modeLight', 'Light')}</span>
                          </div>

                          {/* Interactive Card inside canvas */}
                          <div
                            className="p-5 transition-all duration-300 space-y-4 relative overflow-hidden"
                            style={{
                              backgroundColor: previewColors.card,
                              borderColor: previewColors.border,
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              borderRadius: radius,
                              boxShadow:
                                shadowStyle === 'pronounced'
                                  ? `0 20px 48px -4px rgba(0,0,0,0.45), 0 0 25px ${previewColors.shadowGlow}25`
                                  : shadowStyle === 'layered'
                                  ? `0 10px 30px -3px rgba(0,0,0,0.3), 0 4px 6px -2px rgba(0,0,0,0.18)`
                                  : `0 3px 8px rgba(0,0,0,0.2)`,
                            }}
                          >
                            {/* Accent Badge */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                                style={{
                                  backgroundColor: `${pillAccent}18`,
                                  color: pillAccent,
                                  borderRadius: radius,
                                  borderColor: `${pillAccent}45`,
                                  borderWidth: '1px',
                                }}
                              >
                                <Sparkles className="w-3 h-3 shrink-0" />
                                {t('adminSettings.branding.simBadge')}
                              </span>
                              <span className="text-[10px] font-mono whitespace-nowrap" style={{ color: previewColors.secondary }}>
                                {t('adminSettings.branding.simVersion')}
                              </span>
                            </div>

                            {/* Headings & Content */}
                            <div className="space-y-1.5">
                              <h4
                                className="text-base font-bold leading-tight"
                                style={{ color: previewColors.textHeading }}
                              >
                                {t('adminSettings.branding.simTitle')}
                              </h4>
                              <p
                                className="text-xs leading-relaxed opacity-75 break-words"
                                style={{ color: previewColors.textHeading }}
                              >
                                {t('adminSettings.branding.simBody', { bg: previewColors.background, card: previewColors.card })}
                              </p>
                            </div>

                            {/* Interactive Action Buttons */}
                            <div className="pt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                className="flex-1 min-w-[120px] px-3 py-2 text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                style={{
                                  backgroundColor: previewColors.primary,
                                  color: previewResolvedMode === 'dark' ? '#09090B' : '#FFFFFF',
                                  borderRadius: radius,
                                  boxShadow: `0 4px 14px ${previewColors.primary}35`,
                                }}
                              >
                                <span className="truncate">{t('adminSettings.branding.simPrimaryBtn')}</span>
                                <ArrowRight className="w-3 h-3 shrink-0" />
                              </button>
                              <button
                                type="button"
                                className="px-3 py-2 text-xs font-semibold transition-all border cursor-pointer shrink-0"
                                style={{
                                  borderColor: `${previewColors.secondary}60`,
                                  color: previewColors.secondary,
                                  borderRadius: radius,
                                  backgroundColor: 'transparent',
                                }}
                              >
                                {t('adminSettings.branding.simSecondaryBtn')}
                              </button>
                            </div>
                          </div>

                          {/* Micro info note */}
                          <div className="text-[10px] text-center opacity-60" style={{ color: previewColors.textHeading }}>
                            {t('adminSettings.branding.simFooter')}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Bottom Save Action in Studio */}
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-lg shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{t('adminSettings.branding.saveAndApply')}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FISCAL & LEGAL IDENTITY */}
          {activeTab === 'fiscal' && (
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-text-heading">{t('adminSettings.fiscal.title')}</h3>
                <p className="text-xs text-text-caption mt-0.5">
                  {t('adminSettings.fiscal.subtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.legalName')}</label>
                  <input
                    type="text"
                    value={company.companyName}
                    onChange={(e) => setCompany({ ...company, companyName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.tradeName')}</label>
                  <input
                    type="text"
                    value={company.tradeName}
                    onChange={(e) => setCompany({ ...company, tradeName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.legalForm')}</label>
                  <input
                    type="text"
                    value={company.legalForm}
                    onChange={(e) => setCompany({ ...company, legalForm: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.rc')}</label>
                  <input
                    type="text"
                    value={company.rc}
                    onChange={(e) => setCompany({ ...company, rc: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.nif')}</label>
                  <input
                    type="text"
                    value={company.nif}
                    onChange={(e) => setCompany({ ...company, nif: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.nis')}</label>
                  <input
                    type="text"
                    value={company.nis}
                    onChange={(e) => setCompany({ ...company, nis: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.phone')}</label>
                  <input
                    type="text"
                    value={company.telephone}
                    onChange={(e) => setCompany({ ...company, telephone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.email')}</label>
                  <input
                    type="email"
                    value={company.email}
                    onChange={(e) => setCompany({ ...company, email: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.website')}</label>
                  <input
                    type="url"
                    value={company.website}
                    onChange={(e) => setCompany({ ...company, website: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.address')}</label>
                  <input
                    type="text"
                    value={company.address}
                    onChange={(e) => setCompany({ ...company, address: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.fiscal.postalCode')}</label>
                  <input
                    type="text"
                    value={company.postalCode}
                    onChange={(e) => setCompany({ ...company, postalCode: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: REGIONAL & LOCALIZATION */}
          {activeTab === 'regional' && (
            <div className="bg-card border border-border/50 rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-text-heading">{t('adminSettings.regional.title')}</h3>
                <p className="text-xs text-text-caption mt-0.5">
                  {t('adminSettings.regional.subtitle')}
                </p>
              </div>

              {/* Active Languages Policy Toggles */}
              <div className="p-4 rounded-2xl bg-surface-sunken/50 border border-border/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-text-heading">
                      {t('adminSettings.regional.activeLangsTitle')}
                    </h4>
                    <p className="text-[11px] text-text-caption mt-0.5">
                      {t('adminSettings.regional.activeLangsDesc')}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 font-semibold">
                    {t('adminSettings.regional.activeCount', { count: regional.enabledLanguages.length, total: ALL_SUPPORTED_LANGUAGES.length })}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {ALL_SUPPORTED_LANGUAGES.map((code) => {
                    const meta = LANGUAGE_META[code];
                    const isEnabled = regional.enabledLanguages.includes(code);
                    const isLastActive = isEnabled && regional.enabledLanguages.length <= 1;
                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={isLastActive}
                        onClick={() => handleToggleLanguage(code)}
                        aria-pressed={isEnabled}
                        title={isLastActive ? t('adminSettings.regional.minOneLangTooltip') : undefined}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-start transition-all min-h-[54px] ${
                          isEnabled
                            ? 'bg-primary/10 border-primary/40 text-text-heading shadow-xs'
                            : 'bg-surface border-border/50 text-text-caption opacity-70 hover:opacity-100'
                        } ${isLastActive ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold font-mono uppercase">{meta.shortLabel}</span>
                            <span className="text-xs font-semibold truncate">{meta.nativeLabel}</span>
                          </div>
                          <span className="text-[10px] text-text-caption uppercase tracking-wider block mt-0.5">
                            {t('adminSettings.regional.directionLabel', { dir: meta.dir.toUpperCase() })}
                          </span>
                        </div>
                        <span
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                            isEnabled ? 'bg-primary justify-end' : 'bg-border/60 justify-start'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.regional.defaultLang')}</label>
                  <select
                    value={regional.language}
                    onChange={(e) => setRegional({ ...regional, language: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  >
                    {regional.enabledLanguages.map((code) => {
                      const meta = LANGUAGE_META[code];
                      return (
                        <option key={code} value={code}>
                          {meta.nativeLabel} ({meta.shortLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.regional.currency')}</label>
                  <select
                    value={regional.currency}
                    onChange={(e) => setRegional({ ...regional, currency: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  >
                    <option value="DZD">DZD</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.regional.dateFormat')}</label>
                  <select
                    value={regional.dateFormat}
                    onChange={(e) => setRegional({ ...regional, dateFormat: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.regional.timezone')}</label>
                  <input
                    type="text"
                    value={regional.timezone}
                    onChange={(e) => setRegional({ ...regional, timezone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: STORAGE & CLOUD MEDIA */}
          {activeTab === 'storage' && (
            <div className="space-y-4">
              <MediaProviderForm />
            </div>
          )}

          {/* TAB 5: SECURITY & POLICIES */}
          {activeTab === 'security' && (
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-text-heading">{t('adminSettings.security.title')}</h3>
                <p className="text-xs text-text-caption mt-0.5">
                  {t('adminSettings.security.subtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">
                    {t('adminSettings.security.sessionTimeout')}
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="1440"
                    value={security.sessionTimeoutMinutes}
                    onChange={(e) => setSecurity({ ...security, sessionTimeoutMinutes: parseInt(e.target.value) || 30 })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">
                    {t('adminSettings.security.maxAttempts')}
                  </label>
                  <input
                    type="number"
                    min="3"
                    max="20"
                    value={security.maxFailedAttempts}
                    onChange={(e) => setSecurity({ ...security, maxFailedAttempts: parseInt(e.target.value) || 5 })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-text-caption mb-1">
                    {t('adminSettings.security.ipWhitelist')}
                  </label>
                  <input
                    type="text"
                    placeholder="ex: 192.168.1.0/24, 105.101.0.0/16"
                    value={security.ipWhitelist}
                    onChange={(e) => setSecurity({ ...security, ipWhitelist: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="checkbox"
                    id="mfaToggle"
                    checked={security.enforceMfa}
                    onChange={(e) => setSecurity({ ...security, enforceMfa: e.target.checked })}
                    className="w-4 h-4 rounded border-border text-primary cursor-pointer"
                  />
                  <label htmlFor="mfaToggle" className="text-xs text-text-heading cursor-pointer">
                    {t('adminSettings.security.enforceMfa')}
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-text-heading">{t('adminSettings.notifications.title')}</h3>
                <p className="text-xs text-text-caption mt-0.5">
                  {t('adminSettings.notifications.subtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.notifications.smtpHost')}</label>
                  <input
                    type="text"
                    value={notifications.smtpHost}
                    onChange={(e) => setNotifications({ ...notifications, smtpHost: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.notifications.smtpPort')}</label>
                  <input
                    type="number"
                    value={notifications.smtpPort}
                    onChange={(e) => setNotifications({ ...notifications, smtpPort: parseInt(e.target.value) || 587 })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.notifications.senderName')}</label>
                  <input
                    type="text"
                    value={notifications.smtpSenderName}
                    onChange={(e) => setNotifications({ ...notifications, smtpSenderName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminSettings.notifications.smtpUser')}</label>
                  <input
                    type="email"
                    value={notifications.smtpUser}
                    onChange={(e) => setNotifications({ ...notifications, smtpUser: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: PUBLIC VITRINE CONTENT - FULL EMBEDDED CONTROL PANEL */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              <SiteContentControlPanel />
            </div>
          )}
        </main>
      </div>

      <MediaSelectDialog
        isOpen={Boolean(logoMediaTarget)}
        onClose={() => setLogoMediaTarget(null)}
        multiple={false}
        acceptedFileTypes="image/*"
        onSelect={(assets) => {
          if (logoMediaTarget && assets.length > 0) {
            const first = assets[0];
            const url = first.isExternal ? first.path : `/api/media/${first.id}/stream`;
            updateLogoVariant(logoMediaTarget.lang, logoMediaTarget.mode, url);
          }
          setLogoMediaTarget(null);
        }}
      />
    </div>
  );
};

export default AppSettingsPage;
