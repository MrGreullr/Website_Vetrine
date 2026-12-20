using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;
using App.Domain.Enums;

namespace App.Application.DTOs.VisitorSubmissions
{
    public record MediaAssetSummaryDto(
        Guid Id,
        string FileName,
        string? ContentType
    );

    public record VisitorSubmissionDto(
        Guid Id,
        string FullName,
        string Phone,
        string? Email,
        string? BuildingName,
        string? TypologyInterest,
        string? Message,
        SubmissionType Type,
        DateOnly? PreferredDate,
        string? PreferredTimeSlot,
        SubmissionStatus Status,
        bool IsRead,
        bool HasAttachments,
        string? AdminNotes,
        DateTime CreatedAt,
        List<MediaAssetSummaryDto> MediaAssets
    );
    public class VisitorSubmissionPagedRequest
    {
        [Range(1, int.MaxValue)]
        public int Page { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 10;

        public string? SearchTerm { get; set; }
        public SubmissionStatus? Status { get; set; }
        public SubmissionType? Type { get; set; }
    }

}
