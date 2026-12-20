using App.Domain.Interfaces;

namespace App.Domain.Entities
{
    public abstract class BaseEntity : IAuditableEntity
    {
        /// <summary>
        /// Unique identifier for the entity (GUID, generated automatically).
        /// </summary>
        public Guid Id { get; set; }

        /// <summary>
        /// Indicates whether the entity is active.
        /// Soft-delete (archived) if set to false.
        /// </summary>
        public bool IsActive { get; set; } = true;
        /// <summary>
        /// The Tenant this entity belongs to.
        /// Used by the Global Query Filter in ApplicationDbContext to ensure data isolation.
        /// </summary>
        public Guid TenantId { get; set; }
        public bool IsSystemData { get; set; } = false;

        // IAuditableEntity Implementation
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public Guid? CreatedBy { get; set; }
        public DateTime? LastModifiedAt { get; set; }
        public Guid? LastModifiedBy { get; set; }
    }
}
