import React from 'react';
import { useTranslation } from 'react-i18next';
import { Tag, Sparkles } from 'lucide-react';

interface VariantPricingEditorProps {
    price: string;
    originalPrice: string;
    hasDiscount: boolean;
    discountText: string;
    currency?: string;
    onPriceChange: (val: string) => void;
    onOriginalPriceChange: (val: string) => void;
    onHasDiscountChange: (checked: boolean) => void;
    onDiscountTextChange: (val: string) => void;
}

export const VariantPricingEditor: React.FC<VariantPricingEditorProps> = ({
    price,
    originalPrice,
    hasDiscount,
    discountText,
    currency = 'USD',
    onPriceChange,
    onOriginalPriceChange,
    onHasDiscountChange,
    onDiscountTextChange
}) => {
    const { t } = useTranslation();
    const parsedPrice = parseFloat(price);
    const parsedOriginal = parseFloat(originalPrice);
    const computedPct =
        !isNaN(parsedPrice) && !isNaN(parsedOriginal) && parsedOriginal > parsedPrice && parsedOriginal > 0
            ? Math.round(((parsedOriginal - parsedPrice) / parsedOriginal) * 100)
            : null;

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label className="block text-[11px] font-medium text-text-caption mb-1">
                        {t('adminCatalog.variantActivePrice', { currency, defaultValue: `Active Price (${currency})` })}
                    </label>
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={price}
                        onChange={(e) => onPriceChange(e.target.value)}
                        placeholder={t('adminCatalog.variantPricePlaceholder', 'e.g., 1500')}
                        className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface-raised text-xs text-text-heading font-mono"
                    />
                </div>
                <div>
                    <label className="block text-[11px] font-medium text-text-caption mb-1">
                        {t('adminCatalog.variantOriginalPrice', { currency, defaultValue: `Original / Strikethrough Price (${currency})` })}
                    </label>
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={originalPrice}
                        onChange={(e) => onOriginalPriceChange(e.target.value)}
                        placeholder={t('adminCatalog.variantOriginalPricePlaceholder', 'Optional (e.g., 1900)')}
                        className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface-raised text-xs text-text-heading font-mono"
                    />
                </div>
            </div>

            <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-text-heading">
                        <input
                            type="checkbox"
                            checked={hasDiscount}
                            onChange={(e) => onHasDiscountChange(e.target.checked)}
                            className="h-4 w-4 text-primary rounded border-primary/50 cursor-pointer"
                        />
                        <span className="flex items-center gap-1.5">
                            <Tag className="w-3.5 h-3.5 text-primary" />
                            {t('adminCatalog.variantPromoToggle', 'Enable promotional badge on this variant')}
                        </span>
                    </label>

                    {hasDiscount && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/15 text-primary border border-primary/40">
                            <Sparkles className="w-3 h-3" />
                            {discountText.trim() || (computedPct ? `-${computedPct}%` : t('adminCatalog.specialOffer', 'Special Offer'))}
                        </span>
                    )}
                </div>

                {hasDiscount && (
                    <div>
                        <label className="block text-[11px] text-text-caption mb-1">
                            {t('adminCatalog.variantBadgeLabelHint', 'Badge label (e.g., -20%, Launch Edition, Limited Offer)')}
                        </label>
                        <input
                            type="text"
                            maxLength={100}
                            value={discountText}
                            onChange={(e) => onDiscountTextChange(e.target.value)}
                            placeholder={computedPct ? `-${computedPct}% ${t('adminCatalog.specialOffer', 'Special Offer')}` : t('adminCatalog.specialOffer', 'Special Offer')}
                            className="w-full px-3 py-1.5 rounded-lg border border-border/60 bg-surface-raised text-xs text-text-heading"
                        />
                    </div>
                )}
            </div>
        </div>
    );
};
