using System;
using System.Collections.Generic;
using App.Domain.Auditing;
using App.Domain.Constants;
using App.Domain.Interfaces;

namespace App.Domain.Entities.Catalog
{
    [Auditable(DisplayName = "Catalog Item", Category = AuditCategory.DataChange)]
    public class CatalogItem : BaseEntity, ISoftDeletable
    {
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }
        public Guid? DeletedBy { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;

        // Core Agnostic Properties mapped to persisted columns
        public string Developer { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public string DeliveryDate { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string ShortDescription { get; set; } = string.Empty;
        public bool IsFeatured { get; set; } = false;
        public bool HasDiscount { get; set; } = false;
        public string? DiscountText { get; set; }

        // Technical SEO & AEO Metadata
        public string? SeoDescription { get; set; }
        public List<string> SeoKeywords { get; set; } = new();

        // Localized per-language translations stored as JSON map keyed by language code ("fr", "en", "ar")
        public string TranslationsJson { get; set; } = "{}";

        // Agnostic Semantic Accessors
        public string Subtitle
        {
            get => Developer;
            set => Developer = value ?? string.Empty;
        }

        public string Category
        {
            get => Location;
            set => Location = value ?? string.Empty;
        }

        public string ReferencePeriod
        {
            get => DeliveryDate;
            set => DeliveryDate = value ?? string.Empty;
        }

        // Primary Hero Media
        public Guid? HeroImageMediaAssetId { get; set; }
        public MediaAsset? HeroImageMediaAsset { get; set; }

        // Showcase / Exposition gallery (stored as JSON array of GUIDs)
        public List<Guid> GalleryMediaAssetIds { get; set; } = new();

        // Owned Entities / JSON Columns
        public List<ItemStat> Stats { get; set; } = new();
        public ItemOverview Vision { get; set; } = new();
        public ItemOverview Overview
        {
            get => Vision;
            set => Vision = value ?? new();
        }

        public ItemSpecifications Materials { get; set; } = new();
        public ItemSpecifications Specifications
        {
            get => Materials;
            set => Materials = value ?? new();
        }

        // Key Commitments / Guarantees
        public List<string> Commitments { get; set; } = new();

        // Relational Item Variants
        public IReadOnlyCollection<ItemVariant> Units => _units.AsReadOnly();
        public IReadOnlyCollection<ItemVariant> Variants => _units.AsReadOnly();
        private readonly List<ItemVariant> _units = new();

        public void AddVariant(ItemVariant variant)
        {
            variant.ProjectId = Id;
            _units.Add(variant);
        }

        public void AddUnit(ItemVariant unit)
        {
            AddVariant(unit);
        }
    }
}
