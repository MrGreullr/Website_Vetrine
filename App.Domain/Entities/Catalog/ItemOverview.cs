using System;
using System.Collections.Generic;

namespace App.Domain.Entities.Catalog
{
    public class ItemOverview
    {
        public string Headline { get; set; } = string.Empty;
        public List<string> Paragraphs { get; set; } = new();
        public string QuoteText { get; set; } = string.Empty;
        public string QuoteAuthor { get; set; } = string.Empty;
        public List<OverviewImage> Images { get; set; } = new();
    }

    public class OverviewImage
    {
        public Guid? MediaAssetId { get; set; }
        public string Alt { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string HeightClass { get; set; } = string.Empty;
    }
}
