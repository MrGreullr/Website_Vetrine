using App.Domain.Auditing;
using App.Domain.Interfaces;
using Microsoft.AspNetCore.Identity;

namespace App.Infrastructure.Identity
{
    [Auditable(DisplayName = "User Account", Category = AuditCategory.SecurityEvent)]
    public class ApplicationUser : IdentityUser<Guid>, IAuditableEntity
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public string? ProfilePictureUrl { get; set; }
        public Guid? ProfilePictureMediaAssetId { get; set; }

        // Organizational & Account Profile (Domain-Agnostic)
        public string? JobTitle { get; set; }
        public string? Department { get; set; }
        public string? Region { get; set; }
        public string? AccountCode { get; set; }
        public string? Bio { get; set; }

        // Hardware Security Token (FIDO2 / WebAuthn)
        public bool HardwareTokenBound { get; set; } = false;
        public string? HardwareTokenName { get; set; }
        public string? HardwareTokenKeyId { get; set; }
        public DateTime? HardwareTokenBoundAt { get; set; }

        // Core Status & Locales
        public bool IsActive { get; set; } = true;
        public bool IsVIP { get; set; } = false;
        public bool IsBanned { get; set; } = false;
        public DateTime BanDate { get; set; }
        public decimal BanDurationDays { get; set; }
        public string PreferredLanguage { get; set; } = "en-US";

        // Security / Auth
        [NotAuditable]
        public DateTime? LastLogin { get; set; }
        [NotAuditable]
        public string? RefreshToken { get; set; }
        [NotAuditable]
        public DateTime? RefreshTokenExpiryTime { get; set; }

        // IAuditableEntity Implementation
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public Guid? CreatedBy { get; set; }
        public DateTime? LastModifiedAt { get; set; }
        public Guid? LastModifiedBy { get; set; }
    }
}

