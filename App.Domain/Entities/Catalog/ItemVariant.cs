using System;
using System.Collections.Generic;
using App.Domain.Auditing;
using App.Domain.Constants;
using App.Domain.Interfaces;

namespace App.Domain.Entities.Catalog
{
    [Auditable(DisplayName = "Item Variant", Category = AuditCategory.DataChange)]
    public class ItemVariant : BaseEntity, ISoftDeletable
    {
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }
        public Guid? DeletedBy { get; set; }
        public Guid ProjectId { get; set; }
        public CatalogItem Project { get; set; } = null!;

        // Persisted columns in existing database schema
        public string Level { get; set; } = string.Empty;
        public string Typology { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string DimensionSpec { get; set; } = string.Empty;
        public string SurfaceExt { get; set; } = string.Empty;
        public decimal? Price { get; set; }
        public decimal? OriginalPrice { get; set; }
        public bool HasDiscount { get; set; } = false;
        public string? DiscountText { get; set; }
        public int Bedrooms { get; set; }
        public int Bathrooms { get; set; }
        public string Status { get; set; } = "Available";
        public List<string> Rooms { get; set; } = new();
        public bool IsFeatured { get; set; }

        // Localized per-language translations stored as JSON map keyed by language code ("fr", "en", "ar")
        public string TranslationsJson { get; set; } = "{}";

        public Guid? CoverImageMediaAssetId { get; set; }
        public MediaAsset? CoverImageMediaAsset { get; set; }

        public Guid? BlueprintMediaAssetId { get; set; }
        public MediaAsset? BlueprintMediaAsset { get; set; }

        // Agnostic Semantic Accessors
        public string VariantName
        {
            get => Title;
            set => Title = value ?? string.Empty;
        }

        public string ReferenceCode
        {
            get => Typology;
            set => Typology = value ?? string.Empty;
        }

        public string Subtitle
        {
            get => Level;
            set => Level = value ?? string.Empty;
        }

        public Guid? DocumentAttachmentMediaAssetId
        {
            get => BlueprintMediaAssetId;
            set => BlueprintMediaAssetId = value;
        }

        public MediaAsset? DocumentAttachmentMediaAsset
        {
            get => BlueprintMediaAsset;
            set => BlueprintMediaAsset = value;
        }

        // Dynamic Key-Value specifications accessor (mapped to/from Rooms formatted as "Key: Value (Unit)")
        public List<ItemVariantAttribute> Attributes
        {
            get
            {
                var list = new List<ItemVariantAttribute>();
                if (Rooms == null) return list;
                foreach (var r in Rooms)
                {
                    if (string.IsNullOrWhiteSpace(r)) continue;
                    var parts = r.Split(new[] { ':' }, 2);
                    if (parts.Length == 2)
                    {
                        var valAndUnit = parts[1].Trim();
                        var unit = "";
                        if (valAndUnit.EndsWith(")") && valAndUnit.Contains("("))
                        {
                            var open = valAndUnit.LastIndexOf('(');
                            unit = valAndUnit.Substring(open + 1, valAndUnit.Length - open - 2);
                            valAndUnit = valAndUnit.Substring(0, open).Trim();
                        }
                        list.Add(new ItemVariantAttribute
                        {
                            Key = parts[0].Trim(),
                            Value = valAndUnit,
                            Unit = unit
                        });
                    }
                    else
                    {
                        list.Add(new ItemVariantAttribute
                        {
                            Key = "Spec",
                            Value = r.Trim()
                        });
                    }
                }
                return list;
            }
            set
            {
                if (value == null)
                {
                    Rooms = new List<string>();
                    return;
                }
                Rooms = new List<string>();
                foreach (var attr in value)
                {
                    if (string.IsNullOrWhiteSpace(attr.Key) && string.IsNullOrWhiteSpace(attr.Value)) continue;
                    var formatted = !string.IsNullOrWhiteSpace(attr.Unit)
                        ? $"{attr.Key}: {attr.Value} ({attr.Unit})"
                        : $"{attr.Key}: {attr.Value}";
                    Rooms.Add(formatted);
                }
            }
        }
    }
}
