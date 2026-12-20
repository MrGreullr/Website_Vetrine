import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Grid, Tag, RotateCcw, ChevronDown, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CatalogSearchFilter, CatalogFilterOptionsDto } from '@/features/catalog/types/catalog.type';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import { useLanguageStore } from '@/stores/language.store';

export interface CatalogSearchBarProps {
  variant?: 'hero' | 'catalog';
  initialFilters?: CatalogSearchFilter;
  onSearch?: (filters: CatalogSearchFilter) => void;
  className?: string;
}

interface CustomDropdownProps {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (val: string) => void;
  icon: React.ComponentType<{ className?: string }>;
  isHero?: boolean;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({
  label,
  value,
  options,
  onChange,
  icon: Icon,
  isHero = true
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${isHero ? 'lg:flex-1' : 'md:flex-1'} min-w-0 sm:min-w-[140px]`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center gap-3 px-3.5 py-3 lg:py-2.5 text-left rounded-xl transition-all cursor-pointer group ${
          isOpen
            ? isHero ? 'bg-secondary/25' : 'bg-primary/15'
            : isHero ? 'hover:bg-white/10' : 'hover:bg-muted/80'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className={`p-2 rounded-xl shrink-0 group-hover:scale-105 transition-transform ${
          isHero ? 'bg-secondary/20 text-secondary' : 'bg-primary/15 text-primary'
        }`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <span className={`block text-[10px] font-bold uppercase tracking-wider ${
            isHero ? 'text-secondary/90' : 'text-primary'
          }`}>
            {label}
          </span>
          <span className={`block text-xs md:text-sm font-semibold truncate ${
            isHero ? 'text-white' : 'text-foreground'
          }`}>
            {selectedOption?.label}
          </span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
          isOpen ? 'rotate-180 text-primary' : isHero ? 'text-white/40' : 'text-text-caption'
        }`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-50 left-0 right-0 mt-2 bg-popover text-popover-foreground backdrop-blur-xl border border-border rounded-2xl shadow-2xl py-2 max-h-60 overflow-y-auto scrollbar-thin focus:outline-none animate-in fade-in zoom-in-95 duration-150"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value || '__all__'}
                role="option"
                aria-selected={isSelected}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm transition-colors text-left cursor-pointer ${
                  isSelected
                    ? 'bg-primary/15 text-primary font-semibold'
                    : 'text-popover-foreground hover:bg-muted'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-secondary shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const CatalogSearchBar: React.FC<CatalogSearchBarProps> = ({
  variant = 'hero',
  initialFilters = {},
  onSearch,
  className = ''
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const isHero = variant === 'hero';

  const [location, setLocation] = useState(initialFilters.location || '');
  const [typology, setTypology] = useState(initialFilters.typology || '');
  const [status, setStatus] = useState(initialFilters.status || '');
  const [searchTerm, setSearchTerm] = useState(initialFilters.searchTerm || '');

  const language = useLanguageStore((s) => s.language);
  const [dynamicOptions, setDynamicOptions] = useState<CatalogFilterOptionsDto | null>(null);

  useEffect(() => {
    let isMounted = true;
    CatalogService.getFilterOptions()
      .then((opts) => {
        if (isMounted && opts) setDynamicOptions(opts);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [language]);

  const locationOptions = useMemo(() => {
    const defaultLocations = [
      { label: t('catalog.allLocations', 'All Locations'), value: '' },
      { label: t('catalog.zonePrimary', 'Primary Zone'), value: 'Zone-1' },
      { label: t('catalog.zoneSecondary', 'Secondary Zone'), value: 'Zone-2' },
      { label: t('catalog.zoneHub', 'Central Hub'), value: 'Hub' }
    ];
    if (!dynamicOptions?.locations?.length) return defaultLocations;
    return [
      { label: t('catalog.allLocations', 'All Locations'), value: '' },
      ...dynamicOptions.locations.map((loc) => ({ label: loc, value: loc }))
    ];
  }, [dynamicOptions, t]);

  const typologyOptions = useMemo(() => {
    const defaultTypologies = [
      { label: t('catalog.allCategories', 'All Categories'), value: '' },
      { label: t('catalog.tierStandard', 'Standard'), value: 'Standard' },
      { label: t('catalog.tierPremium', 'Premium'), value: 'Premium' },
      { label: t('catalog.tierEnterprise', 'Enterprise'), value: 'Enterprise' }
    ];
    if (!dynamicOptions?.typologies?.length) return defaultTypologies;
    return [
      { label: t('catalog.allCategories', 'All Categories'), value: '' },
      ...dynamicOptions.typologies.map((typ) => ({ label: typ, value: typ }))
    ];
  }, [dynamicOptions, t]);

  const statusOptions = useMemo(() => {
    const defaultStatuses = [
      { label: t('catalog.allStatuses', 'All Statuses'), value: '' },
      { label: t('catalog.statusProgress', 'In Progress'), value: 'Under Construction' },
      { label: t('catalog.statusUpcoming', 'Upcoming'), value: 'Upcoming' },
      { label: t('catalog.statusReady', 'Active / Ready'), value: 'Completed' }
    ];
    if (!dynamicOptions?.statuses?.length) return defaultStatuses;
    return [
      { label: t('catalog.allStatuses', 'All Statuses'), value: '' },
      ...dynamicOptions.statuses.map((st) => ({ label: st, value: st }))
    ];
  }, [dynamicOptions, t]);

  const hasActiveFilters = Boolean(location || typology || status || searchTerm);

  const handleReset = () => {
    setLocation('');
    setTypology('');
    setStatus('');
    setSearchTerm('');
    if (onSearch) {
      onSearch({});
    }
  };

  const handleExecuteSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const filters: CatalogSearchFilter = {
      location: location || undefined,
      typology: typology || undefined,
      status: status || undefined,
      searchTerm: searchTerm.trim() || undefined
    };

    if (onSearch) {
      onSearch(filters);
    } else {
      const params = new URLSearchParams();
      if (filters.location) params.set('location', filters.location);
      if (filters.typology) params.set('typology', filters.typology);
      if (filters.status) params.set('status', filters.status);
      if (filters.searchTerm) params.set('q', filters.searchTerm);
      navigate(`/catalog?${params.toString()}`);
    }
  };

  return (
    <form
      onSubmit={handleExecuteSearch}
      className={`relative w-full ${className} ${
        isHero
          ? 'bg-zinc-950/75 border border-secondary/30 backdrop-blur-2xl p-2.5 sm:p-3 rounded-2xl md:rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.5)]'
          : 'bg-card border border-border p-2 rounded-2xl shadow-sm'
      }`}
    >
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2">
        <CustomDropdown
          label={t('catalog.zone', 'Zone / Location')}
          value={location}
          options={locationOptions}
          onChange={setLocation}
          icon={MapPin}
          isHero={isHero}
        />

        <div className={`hidden lg:block w-px h-8 ${isHero ? 'bg-white/10' : 'bg-border'}`} />

        <CustomDropdown
          label={t('catalog.category', 'Category')}
          value={typology}
          options={typologyOptions}
          onChange={setTypology}
          icon={Grid}
          isHero={isHero}
        />

        <div className={`hidden lg:block w-px h-8 ${isHero ? 'bg-white/10' : 'bg-border'}`} />

        <CustomDropdown
          label={t('catalog.status', 'Status')}
          value={status}
          options={statusOptions}
          onChange={setStatus}
          icon={Tag}
          isHero={isHero}
        />

        <div className={`flex items-center gap-2 mt-1 lg:mt-0 pt-2 lg:pt-0 border-t lg:border-t-0 ${isHero ? 'border-white/10' : 'border-border'}`}>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              title={t('catalog.resetFilters', 'Reset filters')}
              className={`p-3 rounded-xl transition-colors cursor-pointer shrink-0 ${
                isHero
                  ? 'bg-white/10 hover:bg-white/20 text-white/70 hover:text-white'
                  : 'bg-muted hover:bg-muted/80 text-muted-foreground'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3.5 lg:py-3 rounded-xl md:rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-sm tracking-wide shadow-lg shadow-primary/20 transition-all cursor-pointer active:scale-95"
          >
            <Search className="w-4 h-4" />
            <span>{t('catalog.search', 'Search')}</span>
          </button>
        </div>
      </div>
    </form>
  );
};

export const ResidenceSearchBar = CatalogSearchBar;
export default CatalogSearchBar;
