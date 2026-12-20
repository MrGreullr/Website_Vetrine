// VisitorSubmission.cs
using System;
using System.ComponentModel.DataAnnotations;
using App.Domain.Auditing;
using App.Domain.Enums;

namespace App.Domain.Entities
{
    // Fix: Updated DisplayName[cite: 4]
    [Auditable(DisplayName = "Visitor Submission", Category = AuditCategory.DataChange)]
    public class VisitorSubmission : BaseEntity
    {
        public string FullName { get; set; } = string.Empty; // DB requires 150[cite: 3]
        public string Phone { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? BuildingName { get; set; }
        public string? TypologyInterest { get; set; }
        public string? Message { get; set; }

        public SubmissionType Type { get; set; } = SubmissionType.GeneralInquiry;
        public DateOnly? PreferredDate { get; set; }
        public string? PreferredTimeSlot { get; set; }

        public SubmissionStatus Status { get; set; } = SubmissionStatus.Pending; 
        public bool IsRead { get; set; }
        public string? AdminNotes { get; set; }

        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }

        // Compliance & Modern Standards Additions
        public DateTime? ConsentGivenAt { get; set; }
        public bool IsDeleted { get; set; }
        [Timestamp]
        public byte[] RowVersion { get; set; } = Array.Empty<byte>();
        public ICollection<VisitorSubmissionMediaAsset> MediaAssets { get; set; } = new List<VisitorSubmissionMediaAsset>();
    }
}
