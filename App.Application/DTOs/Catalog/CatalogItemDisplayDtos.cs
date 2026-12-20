using System;
using System.Collections.Generic;

namespace App.Application.DTOs.Catalog
{
    public record StatDto(
        string Label,
        string Value
    );

    public record OverviewDto(
        string Headline,
        List<string> Paragraphs,
        string QuoteText,
        string QuoteAuthor,
        List<OverviewImageDto> Images
    );

    public record OverviewImageDto(
        Guid? MediaAssetId,
        string? Src,
        string Alt,
        string Title,
        string Category,
        string HeightClass
    );

    public record SpecificationsDto(
        List<SpecificationDto> MainSpecs,
        List<SpecificationDto> TechHighlights
    );

    public record SpecificationDto(
        string IconName,
        string Title,
        string Description
    );

    public record CatalogItemTranslationDto(
        string? Name = null,
        string? Developer = null,
        string? Location = null,
        string? DeliveryDate = null,
        string? Status = null,
        string? ShortDescription = null,
        string? DiscountText = null,
        string? SeoDescription = null,
        List<string>? SeoKeywords = null,
        List<StatDto>? Stats = null,
        string? VisionHeadline = null,
        List<string>? VisionParagraphs = null,
        string? VisionQuoteText = null,
        string? VisionQuoteAuthor = null,
        List<SpecificationDto>? MainSpecs = null,
        List<SpecificationDto>? TechHighlights = null,
        List<string>? Commitments = null
    );

    public record ItemVariantTranslationDto(
        string? Title = null,
        string? Typology = null,
        string? Level = null,
        string? DiscountText = null,
        List<string>? Rooms = null
    );

    public record CatalogItemSummaryDto(
        Guid Id,
        string Name,
        string Developer,
        string Location,
        string DeliveryDate,
        string Status,
        string ShortDescription,
        string? HeroImageUrl,
        int TotalUnits,
        bool IsFeatured = false,
        bool IsActive = true,
        bool HasDiscount = false,
        string? DiscountText = null,
        string Slug = "",
        IReadOnlyList<string>? SeoKeywords = null,
        string? SeoDescription = null,
        Dictionary<string, CatalogItemTranslationDto>? Translations = null
    );

    public record CatalogItemDisplayDto(
        Guid Id,
        string Name,
        string Developer,
        string Location,
        string DeliveryDate,
        string Status,
        string ShortDescription,
        string? HeroImageUrl,
        Guid? HeroImageMediaAssetId,
        IReadOnlyList<string> GalleryImageUrls,
        IReadOnlyList<Guid> GalleryMediaAssetIds,
        IReadOnlyList<string> AvailableTypologies,
        IReadOnlyList<StatDto> Stats,
        OverviewDto Vision,
        SpecificationsDto Materials,
        IReadOnlyList<VariantDto> Units,
        bool IsFeatured = false,
        bool IsActive = true,
        IReadOnlyList<string>? Commitments = null,
        bool HasDiscount = false,
        string? DiscountText = null,
        string Slug = "",
        IReadOnlyList<string>? SeoKeywords = null,
        string? SeoDescription = null,
        Dictionary<string, CatalogItemTranslationDto>? Translations = null
    );

    public record VariantDto(
        Guid Id,
        Guid ProjectId,
        string Level,
        string Typology,
        string Title,
        string DimensionSpec,
        string SurfaceExt,
        decimal? Price,
        int Bedrooms,
        int Bathrooms,
        string Status,
        IReadOnlyList<string> Rooms,
        bool IsFeatured,
        string? CoverImageUrl,
        string? BlueprintUrl,
        Guid? CoverImageMediaAssetId = null,
        Guid? BlueprintMediaAssetId = null,
        bool HasDiscount = false,
        string? DiscountText = null,
        decimal? OriginalPrice = null,
        Dictionary<string, ItemVariantTranslationDto>? Translations = null
    );

    public record CatalogCardDto(
        Guid Id,
        Guid ProjectId,
        string Title,
        string ProjectName,
        string Location,
        string Typology,
        string Status,
        decimal? Price,
        string DimensionSpec,
        int Bedrooms,
        int Bathrooms,
        string? ImageUrl,
        string Href,
        bool HasDiscount = false,
        string? DiscountText = null,
        decimal? OriginalPrice = null,
        string? Slug = null
    );

    public record CreateVariantDto(
        Guid ProjectId,
        string Level,
        string Typology,
        string Title,
        string DimensionSpec,
        string? SurfaceExt = null,
        decimal? Price = null,
        int? Bedrooms = null,
        int? Bathrooms = null,
        string? Status = null,
        List<string>? Rooms = null,
        bool IsFeatured = false,
        Guid? CoverImageMediaAssetId = null,
        Guid? BlueprintMediaAssetId = null,
        bool HasDiscount = false,
        string? DiscountText = null,
        decimal? OriginalPrice = null,
        Dictionary<string, ItemVariantTranslationDto>? Translations = null
    );

    public record UpdateVariantDto(
        Guid Id,
        string Level,
        string Typology,
        string Title,
        string DimensionSpec,
        string? SurfaceExt = null,
        decimal? Price = null,
        int? Bedrooms = null,
        int? Bathrooms = null,
        string? Status = null,
        List<string>? Rooms = null,
        bool IsFeatured = false,
        Guid? CoverImageMediaAssetId = null,
        Guid? BlueprintMediaAssetId = null,
        bool HasDiscount = false,
        string? DiscountText = null,
        decimal? OriginalPrice = null,
        Dictionary<string, ItemVariantTranslationDto>? Translations = null
    );

    public record CatalogSearchFilter(
        string? Location = null,
        string? Typology = null,
        string? Status = null,
        string? SearchTerm = null,
        bool? IsFeatured = null
    );

    public record CatalogFilterOptionsDto(
        IReadOnlyList<string> Locations,
        IReadOnlyList<string> Typologies,
        IReadOnlyList<string> Statuses
    );

    public record CreateCatalogItemDto(
        string Name,
        string Developer,
        string Location,
        string DeliveryDate,
        string Status,
        string ShortDescription,
        bool IsActive,
        Guid? HeroImageMediaAssetId,
        List<Guid>? GalleryMediaAssetIds,
        List<StatDto>? Stats,
        CreateOverviewDto? Vision,
        CreateSpecificationsDto? Materials,
        bool IsFeatured = false,
        List<string>? Commitments = null,
        bool HasDiscount = false,
        string? DiscountText = null,
        string? SeoDescription = null,
        List<string>? SeoKeywords = null,
        string? Slug = null,
        Dictionary<string, CatalogItemTranslationDto>? Translations = null
    );

    public record UpdateCatalogItemDto(
        Guid Id,
        string Name,
        string Developer,
        string Location,
        string DeliveryDate,
        string Status,
        string ShortDescription,
        bool IsActive,
        Guid? HeroImageMediaAssetId,
        List<Guid>? GalleryMediaAssetIds,
        List<StatDto>? Stats,
        CreateOverviewDto? Vision,
        CreateSpecificationsDto? Materials,
        bool IsFeatured = false,
        List<string>? Commitments = null,
        bool HasDiscount = false,
        string? DiscountText = null,
        string? SeoDescription = null,
        List<string>? SeoKeywords = null,
        string? Slug = null,
        Dictionary<string, CatalogItemTranslationDto>? Translations = null
    );

    public record CreateOverviewDto(
        string Headline,
        List<string> Paragraphs,
        string QuoteText,
        string QuoteAuthor,
        List<CreateOverviewImageDto> Images
    );

    public record CreateOverviewImageDto(
        Guid? MediaAssetId,
        string Alt,
        string Title,
        string Category,
        string HeightClass
    );

    public record CreateSpecificationsDto(
        List<SpecificationDto> MainSpecs,
        List<SpecificationDto> TechHighlights
    );
}
