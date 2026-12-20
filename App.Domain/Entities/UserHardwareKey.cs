using System;

namespace App.Domain.Entities
{
    /// <summary>
    /// Represents a FIDO2 / W3C WebAuthn hardware security key or passkey bound to an operator account.
    /// </summary>
    public class UserHardwareKey
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }
        public string Name { get; set; } = "FIDO2 Security Key";
        public string CredentialId { get; set; } = string.Empty;
        public byte[] PublicKeyCose { get; set; } = Array.Empty<byte>();
        public long SignatureCounter { get; set; }
        public string? Transports { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? LastUsedAt { get; set; }
    }
}
