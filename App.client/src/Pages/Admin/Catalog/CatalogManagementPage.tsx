import React, { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Layers,
  Plus,
  Search,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  RefreshCw,
  Box,
  Tag,
  X
} from 'lucide-react';
import { useCatalogStore } from '@/features/catalog/stores/useCatalogStore';
import { CatalogService } from '@/features/catalog/api/catalogAPI';
import { useSiteSettings } from '@/features/settings/useSiteSettings';
import { PromoBadge } from '@/components/common/PromoBadge';
import { VariantPricingEditor } from './Components/VariantPricingEditor';
import { useLanguageStore, type SupportedLang } from '@/stores/language.store';
import { ActiveLanguageTabs, resolveActiveEditLang } from '@/components/common/LocalizedField';
import { formatLocalizedNumber } from '@/utils/formatDate';
import type {
  CatalogItemSummaryDto,
  CatalogItemDisplayDto,
  CreateCatalogItemDto,
  UpdateCatalogItemDto,
  CreateItemVariantDto,
  CatalogItemTranslationDto,
  ItemVariantTranslationDto
} from '@/features/catalog/types/catalog.type';

export const CatalogManagementPage: React.FC = () => {
  const { t } = useTranslation();
  const { items, isLoading, fetchItems, deleteProject } = useCatalogStore();
  const { regionalInfo } = useSiteSettings();
  const enabledLanguages = useLanguageStore((s) => s.enabledLanguages);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [notice, setNotice] = useState<string | null>(null);

  // Item Modal State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItemSummaryDto | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemSubtitle, setItemSubtitle] = useState('');
  const [itemStatus, setItemStatus] = useState('Available');
  const [itemDescription, setItemDescription] = useState('');
  const [itemSlug, setItemSlug] = useState('');
  const [itemSeoDescription, setItemSeoDescription] = useState('');
  const [itemSeoKeywords, setItemSeoKeywords] = useState<string[]>([]);
  const [newItemKeyword, setNewItemKeyword] = useState('');
  const [itemHasDiscount, setItemHasDiscount] = useState(false);
  const [itemDiscountText, setItemDiscountText] = useState('');
  const [itemIsFeatured, setItemIsFeatured] = useState(false);
  const [itemEditLang, setItemEditLang] = useState<SupportedLang>(() => enabledLanguages[0] || 'en');
  const [itemTranslations, setItemTranslations] = useState<Record<string, CatalogItemTranslationDto>>({});
  const [isSavingItem, setIsSavingItem] = useState(false);

  // Variant Modal State
  const [selectedItemForVariants, setSelectedItemForVariants] = useState<CatalogItemSummaryDto | null>(null);
  const [loadedItemDetails, setLoadedItemDetails] = useState<CatalogItemDisplayDto | null>(null);
  const [isLoadingVariants, setIsLoadingVariants] = useState(false);

  // New Variant Form State
  const [isAddingVariant, setIsAddingVariant] = useState(false);
  const [newVarTitle, setNewVarTitle] = useState('');
  const [newVarRef, setNewVarRef] = useState('');
  const [newVarPrice, setNewVarPrice] = useState<string>('');
  const [newVarOriginalPrice, setNewVarOriginalPrice] = useState<string>('');
  const [newVarHasDiscount, setNewVarHasDiscount] = useState(false);
  const [newVarDiscountText, setNewVarDiscountText] = useState('');
  const [varEditLang, setVarEditLang] = useState<SupportedLang>(() => enabledLanguages[0] || 'en');
  const [newVarTranslations, setNewVarTranslations] = useState<Record<string, ItemVariantTranslationDto>>({});
  const [newVarStatus, setNewVarStatus] = useState('Available');
  const [newVarSpecs] = useState<{ key: string; value: string }[]>([
    { key: 'Performance', value: 'High' }
  ]);
  const [isSavingVariant, setIsSavingVariant] = useState(false);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Categories list derived from current items
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      const cat = i.location || i.developer;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [items]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((i) => {
      const matchesSearch =
        i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        i.shortDescription?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (i.location && i.location.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory =
        selectedCategory === 'all' || i.location === selectedCategory || i.developer === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [items, searchTerm, selectedCategory]);

  const handleOpenCreateItem = () => {
    setEditingItem(null);
    setItemName('');
    setItemSlug('');
    setItemCategory('');
    setItemSubtitle('');
    setItemStatus('Available');
    setItemDescription('');
    setItemSeoDescription('');
    setItemSeoKeywords([]);
    setNewItemKeyword('');
    setItemHasDiscount(false);
    setItemDiscountText('');
    setItemIsFeatured(false);
    setItemTranslations({});
    setItemEditLang(enabledLanguages[0] || 'en');
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (item: CatalogItemSummaryDto) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemSlug(item.slug || '');
    setItemCategory(item.location || '');
    setItemSubtitle(item.developer || '');
    setItemStatus(item.status || 'Available');
    setItemDescription(item.shortDescription || '');
    setItemSeoDescription(item.seoDescription || '');
    setItemSeoKeywords(item.seoKeywords || []);
    setNewItemKeyword('');
    setItemHasDiscount(Boolean(item.hasDiscount));
    setItemDiscountText(item.discountText || '');
    setItemIsFeatured(item.isFeatured ?? false);
    setItemTranslations(item.translations ? { ...item.translations } : {});
    setItemEditLang(enabledLanguages[0] || 'en');
    setIsItemModalOpen(true);
    void CatalogService.getAdminById(item.id)
      .then((details) => {
        if (details.translations) {
          setItemTranslations(details.translations);
        }
      })
      .catch(() => {});
  };

  const safeItemLang = resolveActiveEditLang(itemEditLang, enabledLanguages);
  const safeVarLang = resolveActiveEditLang(varEditLang, enabledLanguages);

  const readItemField = (
    baseVal: string,
    field: 'name' | 'location' | 'developer' | 'shortDescription' | 'seoDescription' | 'discountText'
  ): string => {
    const trVal = itemTranslations[safeItemLang]?.[field];
    if (typeof trVal === 'string') return trVal;
    return safeItemLang === 'en' ? baseVal : '';
  };

  const writeItemField = (
    field: 'name' | 'location' | 'developer' | 'shortDescription' | 'seoDescription' | 'discountText',
    value: string,
    currentBase: string,
    baseSetter: (val: string) => void
  ) => {
    setItemTranslations((prev) => ({
      ...prev,
      [safeItemLang]: {
        ...(prev[safeItemLang] || {}),
        [field]: value,
      },
    }));
    if (safeItemLang === 'en' || !currentBase.trim()) {
      baseSetter(value);
    }
  };

  const readVarField = (
    baseVal: string,
    field: 'title' | 'typology' | 'discountText'
  ): string => {
    const trVal = newVarTranslations[safeVarLang]?.[field];
    if (typeof trVal === 'string') return trVal;
    return safeVarLang === 'en' ? baseVal : '';
  };

  const writeVarField = (
    field: 'title' | 'typology' | 'discountText',
    value: string,
    currentBase: string,
    baseSetter: (val: string) => void
  ) => {
    setNewVarTranslations((prev) => ({
      ...prev,
      [safeVarLang]: {
        ...(prev[safeVarLang] || {}),
        [field]: value,
      },
    }));
    if (safeVarLang === 'en' || !currentBase.trim()) {
      baseSetter(value);
    }
  };

  const handleAddItemKeyword = () => {
    const clean = newItemKeyword.trim();
    if (!clean) return;
    if (!itemSeoKeywords.some((k) => k.toLowerCase() === clean.toLowerCase())) {
      setItemSeoKeywords((prev) => [...prev, clean]);
    }
    setNewItemKeyword('');
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    setIsSavingItem(true);
    try {
      if (editingItem) {
        const updatePayload: UpdateCatalogItemDto = {
          id: editingItem.id,
          name: itemName.trim(),
          slug: itemSlug.trim() || undefined,
          location: itemCategory.trim(),
          developer: itemSubtitle.trim(),
          deliveryDate: editingItem.deliveryDate || '2026',
          status: itemStatus,
          shortDescription: itemDescription.trim(),
          seoDescription: itemSeoDescription.trim() || null,
          seoKeywords: itemSeoKeywords,
          hasDiscount: itemHasDiscount,
          discountText: itemDiscountText.trim() || null,
          isFeatured: itemIsFeatured,
          isActive: true,
          translations: itemTranslations,
        };
        await CatalogService.update(updatePayload);
        showNotice(`Article "${itemName}" mis à jour avec succès.`);
      } else {
        const createPayload: CreateCatalogItemDto = {
          name: itemName.trim(),
          slug: itemSlug.trim() || undefined,
          location: itemCategory.trim(),
          developer: itemSubtitle.trim(),
          deliveryDate: '2026',
          status: itemStatus,
          shortDescription: itemDescription.trim(),
          seoDescription: itemSeoDescription.trim() || null,
          seoKeywords: itemSeoKeywords,
          hasDiscount: itemHasDiscount,
          discountText: itemDiscountText.trim() || null,
          isFeatured: itemIsFeatured,
          isActive: true,
          translations: itemTranslations,
          stats: [
            { label: 'Indice Qualité', value: '100%' },
            { label: 'Disponibilité', value: 'Immédiate' }
          ],
          vision: {
            headline: itemName.trim(),
            paragraphs: [itemDescription.trim() || 'Description détaillée du produit vitrine.'],
            quoteText: 'Excellence architecturale et ingénierie de précision.',
            quoteAuthor: 'Direction Produit',
            images: []
          },
          materials: {
            mainSpecs: [{ iconName: 'ShieldCheck', title: 'Garantie Intégrale', description: 'Certification de conformité aux normes industrielles.' }],
            techHighlights: [{ iconName: 'Layers', title: 'Structure Modulaire', description: 'Conception évolutive avec composants remplaçables.' }]
          }
        };
        await CatalogService.create(createPayload);
        showNotice(`Nouvel article "${itemName}" créé avec succès.`);
      }
      setIsItemModalOpen(false);
      await fetchItems();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erreur lors de la sauvegarde de l’article.');
    } finally {
      setIsSavingItem(false);
    }
  };

  const handleDeleteItem = async (id: string, name: string) => {
    if (!window.confirm(`Confirmez-vous la suppression définitive de "${name}" ?`)) return;
    try {
      await deleteProject(id);
      showNotice(`Article "${name}" supprimé.`);
      await fetchItems();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erreur lors de la suppression.');
    }
  };

  // Open Variant Modal and load full details
  const handleOpenVariantsModal = async (item: CatalogItemSummaryDto) => {
    setSelectedItemForVariants(item);
    setIsLoadingVariants(true);
    setIsAddingVariant(false);
    try {
      const details = await CatalogService.getAdminById(item.id);
      setLoadedItemDetails(details);
    } catch (err) {
      console.error('Failed to load variants:', err);
    } finally {
      setIsLoadingVariants(false);
    }
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForVariants || !newVarTitle.trim()) return;
    setIsSavingVariant(true);

    try {
      const payload: CreateItemVariantDto = {
        projectId: selectedItemForVariants.id,
        title: newVarTitle.trim(),
        typology: newVarRef.trim() || 'VAR-01',
        level: 'Standard',
        dimensionSpec: newVarPrice ? `${newVarPrice} ${regionalInfo.currency}` : 'Standard',
        surfaceExt: 'Spécifications Dédiées',
        price: newVarPrice ? parseFloat(newVarPrice) : null,
        originalPrice: newVarOriginalPrice ? parseFloat(newVarOriginalPrice) : null,
        hasDiscount: newVarHasDiscount,
        discountText: newVarDiscountText.trim() || null,
        bedrooms: 0,
        bathrooms: 0,
        status: newVarStatus,
        rooms: newVarSpecs
          .filter((s) => s.key && s.value)
          .map((s) => `${s.key}: ${s.value}`),
        isFeatured: false,
        translations: newVarTranslations,
      };

      await CatalogService.addVariant(payload);
      showNotice(`Variante "${newVarTitle}" ajoutée avec succès.`);

      // Refresh variants list
      const updated = await CatalogService.getAdminById(selectedItemForVariants.id);
      setLoadedItemDetails(updated);

      setIsAddingVariant(false);
      setNewVarTitle('');
      setNewVarRef('');
      setNewVarPrice('');
      setNewVarOriginalPrice('');
      setNewVarHasDiscount(false);
      setNewVarDiscountText('');
      setNewVarTranslations({});
      await fetchItems();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erreur lors de la création de la variante.');
    } finally {
      setIsSavingVariant(false);
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    if (!window.confirm('Supprimer cette variante ?')) return;
    try {
      await CatalogService.deleteVariant(variantId);
      showNotice('Variante supprimée.');
      if (selectedItemForVariants) {
        const updated = await CatalogService.getAdminById(selectedItemForVariants.id);
        setLoadedItemDetails(updated);
        await fetchItems();
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erreur lors de la suppression de la variante.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider mb-1 font-mono">
            <Layers className="w-4 h-4" />
            <span>{t('adminPages.catalog.eyebrow')}</span>
          </div>
          <h1 className="text-2xl font-bold text-text-heading">{t('adminPages.catalog.title')}</h1>
          <p className="text-xs text-text-caption mt-1">
            {t('adminPages.catalog.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateItem}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shadow-md shadow-primary/20 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('adminPages.catalog.newItem')}</span>
        </button>
      </div>

      {/* Notice Toast */}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2.5 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-surface-raised border border-border/50">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-caption" />
          <input
            type="text"
            placeholder={t('adminCatalog.searchPlaceholder', 'Search by title, category...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading placeholder:text-text-caption"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
          >
            <option value="all">{t('adminCatalog.allCategories', 'All Categories')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fetchItems()}
            title={t('adminCatalog.refreshBtn', 'Refresh')}
            className="p-2 rounded-xl border border-border/60 bg-surface text-text-caption hover:text-text-heading transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Items Table */}
      <div className="rounded-2xl border border-border/40 bg-surface-raised overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border/40 bg-surface/80 text-[11px] font-semibold text-text-caption font-mono uppercase tracking-wider">
                <th className="py-3.5 px-4">{t('adminCatalog.colItem', 'Item & Description')}</th>
                <th className="py-3.5 px-4">{t('adminCatalog.colCategory', 'Category')}</th>
                <th className="py-3.5 px-4">{t('adminCatalog.colStatus', 'Status')}</th>
                <th className="py-3.5 px-4 text-center">{t('adminCatalog.colVariants', 'Variants')}</th>
                <th className="py-3.5 px-4 text-center">{t('adminCatalog.colFeatured', 'Featured')}</th>
                <th className="py-3.5 px-4 text-right">{t('adminCatalog.colActions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {isLoading && items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-caption">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                    {t('common.loading', 'Loading catalog...')}
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-caption">
                    {t('catalogPage.emptyTitle', 'No items found in catalog.')}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-surface/50 transition-colors group">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg border border-border/60 bg-surface overflow-hidden shrink-0">
                          <img
                            src={item.heroImageUrl || '/logo.svg'}
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/logo.svg';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-text-heading truncate group-hover:text-primary transition-colors">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-text-caption truncate max-w-sm">
                            {item.shortDescription || item.developer || 'Article vitrine'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface text-text-caption border border-border/50">
                        <Tag className="w-3 h-3" />
                        <span>{item.location || item.developer || t('catalogPage.generalCategory', 'General')}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'Available' || item.status === 'Actif'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {item.status || 'Disponible'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenVariantsModal(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border/60 bg-surface hover:bg-surface-raised text-[11px] font-medium text-text-heading hover:text-primary transition-all cursor-pointer"
                        title={t('adminCatalog.variantModalTitle', 'Manage variants')}
                      >
                        <Box className="w-3.5 h-3.5 text-primary" />
                        <span>{t('adminCatalog.variantsCount', { count: item.totalUnits || 0, defaultValue: `${item.totalUnits || 0} Variants` })}</span>
                      </button>
                    </td>

                    <td className="py-3 px-4 text-center">
                      {item.isFeatured ? (
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400 mx-auto" />
                      ) : (
                        <Star className="w-4 h-4 text-text-caption/30 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditItem(item)}
                          className="p-1.5 rounded-lg border border-border/40 hover:bg-surface text-text-caption hover:text-text-heading transition-colors cursor-pointer"
                          title={t('adminCatalog.editItemTitle', 'Edit item')}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id, item.name)}
                          className="p-1.5 rounded-lg border border-border/40 hover:bg-red-500/10 text-text-caption hover:text-red-400 transition-colors cursor-pointer"
                          title={t('adminCatalog.deleteItemTitle', 'Delete item')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT ITEM MODAL */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border/60 bg-surface-raised p-4 sm:p-6 shadow-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-3">
              <h3 className="text-base font-bold text-text-heading">
                {editingItem ? t('adminCatalog.editItemTitle', 'Edit Showcase Item') : t('adminCatalog.createModalTitle', 'Create New Item')}
              </h3>
              <div className="flex items-center gap-2">
                <ActiveLanguageTabs
                  activeLang={safeItemLang}
                  onChange={setItemEditLang}
                  compact
                  hasValueForLang={(code) => Boolean(itemTranslations[code]?.name?.trim())}
                />
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="text-text-caption hover:text-text-heading p-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveItem} dir={safeItemLang === 'ar' ? 'rtl' : 'ltr'} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-caption mb-1">
                  {t('adminCatalog.fieldTitle', 'Item Title')} ({safeItemLang.toUpperCase()}) *
                </label>
                <input
                  type="text"
                  required={!itemName.trim()}
                  value={readItemField(itemName, 'name')}
                  onChange={(e) => writeItemField('name', e.target.value, itemName, setItemName)}
                  placeholder={itemName || t('adminCatalog.placeholderTitle', 'e.g., Alpha Module - High Performance System')}
                  className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">
                    {t('adminCatalog.colCategory', 'Category / Segment')} ({safeItemLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={readItemField(itemCategory, 'location')}
                    onChange={(e) => writeItemField('location', e.target.value, itemCategory, setItemCategory)}
                    placeholder={itemCategory || t('adminCatalog.placeholderCategory', 'e.g., Cloud, Hardware, Audit...')}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-caption mb-1">{t('adminCatalog.colStatus', 'Status')}</label>
                  <select
                    value={itemStatus}
                    onChange={(e) => setItemStatus(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                  >
                    <option value="Available">{t('adminCatalog.statusAvailable', 'Available / Live')}</option>
                    <option value="InDevelopment">{t('adminCatalog.statusInDev', 'In Development')}</option>
                    <option value="Reserved">{t('adminCatalog.statusReserved', 'Reserved / On Quote')}</option>
                    <option value="Archived">{t('adminCatalog.statusArchived', 'Archived')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-caption mb-1">
                  {t('adminCatalog.fieldSubtitle', 'Subtitle / Tagline')} ({safeItemLang.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={readItemField(itemSubtitle, 'developer')}
                  onChange={(e) => writeItemField('developer', e.target.value, itemSubtitle, setItemSubtitle)}
                  placeholder={itemSubtitle || t('adminCatalog.placeholderSubtitle', 'e.g., Modular Architecture & Enterprise Resilience')}
                  className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-caption mb-1">
                  {t('adminCatalog.fieldSummary', 'Summary Description')} ({safeItemLang.toUpperCase()})
                </label>
                <textarea
                  rows={2}
                  value={readItemField(itemDescription, 'shortDescription')}
                  onChange={(e) => writeItemField('shortDescription', e.target.value, itemDescription, setItemDescription)}
                  placeholder={itemDescription || t('adminCatalog.placeholderSummary', 'Concise summary displayed on cards and search results...')}
                  className="w-full px-3.5 py-2 rounded-xl border border-border/60 bg-surface text-xs text-text-heading"
                />
              </div>

              {/* SEO & URL Slug */}
              <div className="p-3.5 rounded-xl border border-border/50 bg-surface/60 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-primary font-mono">
                  {t('adminCatalog.seoPromoSection', 'SEO, Canonical URL & Promotion')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-text-caption mb-1">{t('adminCatalog.slugLabel', 'URL Slug (auto if empty)')}</label>
                    <input
                      type="text"
                      value={itemSlug}
                      onChange={(e) => setItemSlug(e.target.value)}
                      placeholder="e.g., enterprise-cloud-alpha"
                      className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface text-xs font-mono text-text-heading"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-text-caption mb-1">
                      {t('adminCatalog.metaDescLabel', 'SEO Meta Description')} ({safeItemLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      maxLength={320}
                      value={readItemField(itemSeoDescription, 'seoDescription')}
                      onChange={(e) => writeItemField('seoDescription', e.target.value, itemSeoDescription, setItemSeoDescription)}
                      placeholder={itemSeoDescription || t('adminCatalog.placeholderMetaDesc', 'Search-engine optimized description')}
                      className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface text-xs text-text-heading"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-text-caption mb-1">{t('adminCatalog.seoKeywordsLabel', 'Item SEO Keywords')}</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newItemKeyword}
                      onChange={(e) => setNewItemKeyword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddItemKeyword();
                        }
                      }}
                      placeholder={t('adminCatalog.addKeywordPlaceholder', 'Add a keyword and press Enter...')}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-border/60 bg-surface text-xs text-text-heading"
                    />
                    <button
                      type="button"
                      onClick={handleAddItemKeyword}
                      className="px-3 py-1.5 rounded-lg bg-primary/15 text-primary border border-primary/30 text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                  {itemSeoKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {itemSeoKeywords.map((kw, idx) => (
                        <span key={kw} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-surface-raised border border-border/60 text-text-heading">
                          {kw}
                          <button
                            type="button"
                            onClick={() => setItemSeoKeywords((prev) => prev.filter((_, i) => i !== idx))}
                            className="hover:text-destructive cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs text-text-heading cursor-pointer">
                    <input
                      type="checkbox"
                      checked={itemHasDiscount}
                      onChange={(e) => setItemHasDiscount(e.target.checked)}
                      className="w-4 h-4 rounded border-border text-primary cursor-pointer"
                    />
                    <span>{t('adminCatalog.promoBadgeLabel', 'Promotion / Offer Badge on card')}</span>
                  </label>
                  {itemHasDiscount && (
                    <input
                      type="text"
                      maxLength={100}
                      value={readItemField(itemDiscountText, 'discountText')}
                      onChange={(e) => writeItemField('discountText', e.target.value, itemDiscountText, setItemDiscountText)}
                      placeholder={itemDiscountText || `${t('adminCatalog.badgeLabel', 'Badge label')} (${safeItemLang.toUpperCase()})`}
                      className="flex-1 min-w-[140px] px-2.5 py-1 rounded-lg border border-border/60 bg-surface text-xs text-text-heading"
                    />
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="featuredCheck"
                  checked={itemIsFeatured}
                  onChange={(e) => setItemIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-border text-primary cursor-pointer"
                />
                <label htmlFor="featuredCheck" className="text-xs text-text-heading cursor-pointer">
                  {t('adminCatalog.featuredHomeLabel', 'Feature on the homepage (Primary Showcase)')}
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border/40">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border/60 text-xs font-medium text-text-caption hover:text-text-heading hover:bg-surface"
                >
                  {t('common.cancel', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingItem}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/20 hover:brightness-110 disabled:opacity-50"
                >
                  {isSavingItem ? t('common.saving', 'Saving...') : t('common.save', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VARIANTS & SPECIFICATIONS MODAL */}
      {selectedItemForVariants && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-border/60 bg-surface-raised p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/40 pb-3 shrink-0">
              <div>
                <h3 className="text-base font-bold text-text-heading">
                  {t('adminCatalog.variantModalTitle', 'Variants & Specifications')} &bull; {selectedItemForVariants.name}
                </h3>
                <p className="text-xs text-text-caption mt-0.5">
                  {t('adminCatalog.variantsSubtitle', 'Configure formats, editions, and technical specifications for this item.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItemForVariants(null)}
                className="text-text-caption hover:text-text-heading text-lg"
              >
                ✕
              </button>
            </div>

            {/* Variants List (Scrollable) */}
            <div className="flex-1 overflow-y-auto space-y-3 min-h-0 pr-1">
              {isLoadingVariants ? (
                <div className="py-12 text-center text-text-caption">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                  {t('common.loading', 'Loading variants...')}
                </div>
              ) : !loadedItemDetails?.units || loadedItemDetails.units.length === 0 ? (
                <div className="py-8 text-center text-text-caption bg-surface/40 rounded-xl border border-border/40">
                  {t('adminCatalog.noVariants', 'No variants configured for this item.')}
                </div>
              ) : (
                loadedItemDetails.units.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-xl border border-border/50 bg-surface flex items-center justify-between gap-3 group hover:border-primary/40 transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-text-heading">{u.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-raised border border-border/50 text-text-caption">
                          {u.typology || 'REF-STD'}
                        </span>
                      </div>
                      <div className="text-[11px] text-text-caption mt-1 flex flex-wrap items-center gap-3">
                        {u.price !== null && u.price !== undefined && (
                          <span className="font-semibold text-primary font-mono flex items-center gap-1.5">
                            {u.hasDiscount && u.originalPrice && u.originalPrice > u.price && (
                              <span className="line-through opacity-50 text-text-caption">
                                {formatLocalizedNumber(u.originalPrice)} {regionalInfo.currency}
                              </span>
                            )}
                            <span>{formatLocalizedNumber(u.price)} {regionalInfo.currency}</span>
                          </span>
                        )}
                        {u.hasDiscount && (
                          <PromoBadge text={u.discountText || 'Offre Spéciale'} size="sm" />
                        )}
                        {u.rooms && u.rooms.length > 0 && (
                          <span>{u.rooms.slice(0, 3).join(' • ')}</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteVariant(u.id)}
                      className="p-1.5 rounded-lg border border-border/40 hover:bg-red-500/10 text-text-caption hover:text-red-400 transition-colors"
                      title="Supprimer la variante"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}

              {/* Add Variant Toggle */}
              {!isAddingVariant ? (
                <button
                  type="button"
                  onClick={() => setIsAddingVariant(true)}
                  className="w-full py-2.5 rounded-xl border border-dashed border-border/70 hover:border-primary text-xs font-semibold text-text-caption hover:text-primary transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('adminCatalog.newVariantTitle', 'Add Variant')}</span>
                </button>
              ) : (
                <form onSubmit={handleCreateVariant} dir={safeVarLang === 'ar' ? 'rtl' : 'ltr'} className="p-4 rounded-xl border border-primary/40 bg-surface space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-text-heading">{t('adminCatalog.newVariantTitle', 'New Variant')}</div>
                    <ActiveLanguageTabs
                      activeLang={safeVarLang}
                      onChange={setVarEditLang}
                      compact
                      hasValueForLang={(code) => Boolean(newVarTranslations[code]?.title?.trim())}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-text-caption mb-1">
                        {t('adminCatalog.variantNameLabel', 'Name / Edition')} ({safeVarLang.toUpperCase()}) *
                      </label>
                      <input
                        type="text"
                        required={!newVarTitle.trim()}
                        value={readVarField(newVarTitle, 'title')}
                        onChange={(e) => writeVarField('title', e.target.value, newVarTitle, setNewVarTitle)}
                        placeholder={newVarTitle || t('adminCatalog.variantNamePlaceholder', 'e.g., Standard Edition')}
                        className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface-raised text-xs text-text-heading"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-text-caption mb-1">
                        {t('adminCatalog.variantCodeLabel', 'Code / Category')} ({safeVarLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={readVarField(newVarRef, 'typology')}
                        onChange={(e) => writeVarField('typology', e.target.value, newVarRef, setNewVarRef)}
                        placeholder={newVarRef || 'e.g., SKU-MOD-01'}
                        className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface-raised text-xs text-text-heading font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-text-caption mb-1">{t('adminCatalog.colStatus', 'Status')}</label>
                    <select
                      value={newVarStatus}
                      onChange={(e) => setNewVarStatus(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface-raised text-xs text-text-heading"
                    >
                      <option value="Available">{t('adminCatalog.statusAvailable', 'Available')}</option>
                      <option value="Reserved">{t('adminCatalog.statusOnOrder', 'On Order')}</option>
                      <option value="Unavailable">{t('adminCatalog.statusUnavailable', 'Unavailable')}</option>
                    </select>
                  </div>

                  <VariantPricingEditor
                    price={newVarPrice}
                    originalPrice={newVarOriginalPrice}
                    hasDiscount={newVarHasDiscount}
                    discountText={readVarField(newVarDiscountText, 'discountText')}
                    currency={regionalInfo.currency}
                    onPriceChange={setNewVarPrice}
                    onOriginalPriceChange={setNewVarOriginalPrice}
                    onHasDiscountChange={setNewVarHasDiscount}
                    onDiscountTextChange={(val) => writeVarField('discountText', val, newVarDiscountText, setNewVarDiscountText)}
                  />

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingVariant(false)}
                      className="px-3 py-1.5 rounded-lg border border-border/60 text-xs text-text-caption hover:text-text-heading"
                    >
                      {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingVariant}
                      className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shadow-sm hover:brightness-110 disabled:opacity-50"
                    >
                      {isSavingVariant ? t('common.saving', 'Creating...') : t('adminCatalog.newVariantTitle', 'Create Variant')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CatalogManagementPage;
