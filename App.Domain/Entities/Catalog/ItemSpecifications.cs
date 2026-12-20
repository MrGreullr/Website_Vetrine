using System.Collections.Generic;

namespace App.Domain.Entities.Catalog
{
    public class ItemSpecifications
    {
        public List<ItemSpecification> MainSpecs { get; set; } = new();
        public List<ItemSpecification> TechHighlights { get; set; } = new();
    }

    public class ItemSpecification
    {
        public string IconName { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
    }
}
