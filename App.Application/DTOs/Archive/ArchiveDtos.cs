using System;
using System.Collections.Generic;

namespace App.Application.DTOs.Archive
{
    public class ArchivedItemDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty; // "media" | "project" | "unit" | "submission"
        public string EntityTypeDisplayName { get; set; } = string.Empty;
        public string? Subtitle { get; set; }
        public string? ThumbnailUrl { get; set; }
        public DateTime? DeletedAt { get; set; }
        public string? DeletedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public int DependenciesCount { get; set; }
        public List<string> Usages { get; set; } = new();
    }

    public class GetArchivedItemsRequest
    {
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 20;
        public string? EntityType { get; set; }
        public string? SearchTerm { get; set; }
    }

    public class ArchiveCountsDto
    {
        public int Total { get; set; }
        public int Media { get; set; }
        public int Projects { get; set; }
        public int Units { get; set; }
        public int Submissions { get; set; }
    }

    public class ArchiveUsageDetailsDto
    {
        public Guid Id { get; set; }
        public string EntityType { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public bool HasDependencies { get; set; }
        public List<ArchiveDependencyItemDto> Dependencies { get; set; } = new();
    }

    public class ArchiveDependencyItemDto
    {
        public string TargetEntityType { get; set; } = string.Empty;
        public string TargetName { get; set; } = string.Empty;
        public string FieldOrRelation { get; set; } = string.Empty;
        public string ActionDescription { get; set; } = string.Empty;
        public string? LocationClue { get; set; }
    }
}
