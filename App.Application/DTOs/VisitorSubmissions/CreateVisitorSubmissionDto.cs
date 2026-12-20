using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;
using App.Domain.Enums;

namespace App.Application.DTOs.VisitorSubmissions
{
    public record CreateVisitorSubmissionDto(
    [Required, StringLength(100)] string FullName,
    [Required, StringLength(30)] string Phone,
    [EmailAddress, StringLength(100)] string? Email,
    [StringLength(100)] string? BuildingName,
    [StringLength(100)] string? TypologyInterest,
    [StringLength(2000)] string? Message,
    [Required] SubmissionType Type,
    DateOnly? PreferredDate,
    [StringLength(50)] string? PreferredTimeSlot,
    List<Guid>? MediaAssetIds
    );
}
