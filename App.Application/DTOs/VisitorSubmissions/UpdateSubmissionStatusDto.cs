using System;
using System.Collections.Generic;
using System.Text;
using App.Domain.Enums;

namespace App.Application.DTOs.VisitorSubmissions
{
    public record UpdateSubmissionStatusDto(
        SubmissionStatus? Status,
        bool? IsRead,
        string? AdminNotes,
        DateOnly? PreferredDate,      // Added mapping field
        string? PreferredTimeSlot     // Added mapping field
    );
}
