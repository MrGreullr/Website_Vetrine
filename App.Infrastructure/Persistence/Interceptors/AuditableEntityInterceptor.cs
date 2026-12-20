using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using App.Application.Interfaces;
using App.Application.Interfaces.Auditing;
using App.Application.Interfaces.Auth;
using App.Domain.Auditing;
using App.Domain.Constants;
using App.Domain.Entities;
using App.Domain.Interfaces;
using App.Infrastructure.Persistence.Auditing;
using System.Reflection;

namespace App.Infrastructure.Persistence.Interceptors
{
    public class AuditableEntityInterceptor : SaveChangesInterceptor
    {
        private readonly ICurrentUserService _currentUserService;
        private readonly ICorrelationContext _correlationContext;
        private readonly System.Collections.Concurrent.ConcurrentDictionary<DbContext, List<AuditEntry>> _auditState = new();

        // Framework-managed properties that should never be audited
        private static readonly HashSet<string> FrameworkPropertyExclusions = new(StringComparer.OrdinalIgnoreCase)
        {
            "ConcurrencyStamp", "SecurityStamp", "NormalizedName", "NormalizedEmail",
            "PasswordHash", "LockoutEnd", "AccessFailedCount", "LockoutEnabled",
            "TwoFactorEnabled", "PhoneNumberConfirmed", "EmailConfirmed",
            "RowVersion", "Timestamp",
            "CreatedAt", "CreatedBy", "LastModifiedAt", "LastModifiedBy"
        };

        public AuditableEntityInterceptor(
            ICurrentUserService currentUserService,
            ICorrelationContext correlationContext)
        {
            _currentUserService = currentUserService;
            _correlationContext = correlationContext;
        }

        public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
        {
            if (eventData.Context != null)
            {
                var auditEntries = OnBeforeSaveChanges(eventData.Context);
                if (auditEntries.Count > 0)
                {
                    _auditState[eventData.Context] = auditEntries;
                }
            }
            return base.SavingChanges(eventData, result);
        }

        public override async ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
        {
            if (eventData.Context != null)
            {
                var auditEntries = OnBeforeSaveChanges(eventData.Context);
                if (auditEntries.Count > 0)
                {
                    _auditState[eventData.Context] = auditEntries;
                }
            }
            return await base.SavingChangesAsync(eventData, result, cancellationToken);
        }

        public override int SavedChanges(SaveChangesCompletedEventData eventData, int result)
        {
            if (eventData.Context != null && _auditState.TryRemove(eventData.Context, out var auditEntries))
            {
                try
                {
                    OnAfterSaveChanges(eventData.Context, auditEntries).GetAwaiter().GetResult();
                }
                catch (Exception)
                {
                    // Outbox messages were already persisted in the primary transaction.
                    // Any failure here is only PK refresh — not critical.
                }
            }
            return base.SavedChanges(eventData, result);
        }

        public override async ValueTask<int> SavedChangesAsync(SaveChangesCompletedEventData eventData, int result, CancellationToken cancellationToken = default)
        {
            if (eventData.Context != null && _auditState.TryRemove(eventData.Context, out var auditEntries))
            {
                try
                {
                    await OnAfterSaveChanges(eventData.Context, auditEntries);
                }
                catch (Exception)
                {
                    // Outbox messages were already persisted in the primary transaction.
                    // Any failure here is only PK refresh — not critical.
                }
            }
            return await base.SavedChangesAsync(eventData, result, cancellationToken);
        }

        private List<AuditEntry> OnBeforeSaveChanges(DbContext? context)
        {
            if (context == null) return new List<AuditEntry>();

            context.ChangeTracker.DetectChanges();
            var userId = _currentUserService.UserId;

            // ── Pass 1: Soft deletes ──────────────────────────────────────────
            // Track which entries were soft-deleted so we can audit them as Delete
            var softDeletedEntries = new HashSet<object>();

            foreach (var entry in context.ChangeTracker.Entries())
            {
                if (entry is { State: EntityState.Deleted, Entity: ISoftDeletable softDeletable })
                {
                    // If the entity is ALREADY soft-deleted, calling Remove() is an intentional hard delete from trash/archive
                    if (softDeletable.IsDeleted)
                    {
                        continue;
                    }

                    softDeletedEntries.Add(entry.Entity);
                    entry.State = EntityState.Modified;
                    softDeletable.IsDeleted = true;
                    softDeletable.DeletedAt = DateTime.UtcNow;
                    softDeletable.DeletedBy = userId;
                }
                else if (entry is { State: EntityState.Modified, Entity: ISoftDeletable sd } &&
                         sd.IsDeleted &&
                         entry.Property(nameof(ISoftDeletable.IsDeleted)).OriginalValue is false or null)
                {
                    softDeletedEntries.Add(entry.Entity);
                    sd.DeletedAt ??= DateTime.UtcNow;
                    sd.DeletedBy ??= userId;
                }
            }

            // If an entity was soft-deleted, its owned JSON/complex child entities must NOT remain in Deleted state,
            // otherwise EF Core's JSON serializer will attempt to mutate __synthesizedOrdinal shadow keys during UPDATE.
            if (softDeletedEntries.Count > 0)
            {
                foreach (var trackedEntry in context.ChangeTracker.Entries())
                {
                    if (trackedEntry.Metadata.IsOwned() && trackedEntry.State == EntityState.Deleted)
                    {
                        if (IsOwnedByAny(trackedEntry, softDeletedEntries))
                        {
                            trackedEntry.State = EntityState.Unchanged;
                        }
                    }
                }
            }

            // Re-detect so soft-delete mutations are visible to the audit loop below
            context.ChangeTracker.DetectChanges();

            // ── Pass 2: Timestamps + Audit ────────────────────────────────────
            var auditEntries = new List<AuditEntry>();
            var outboxMessages = new List<AuditOutboxMessage>();

            foreach (var entry in context.ChangeTracker.Entries())
            {
                // Timestamps (CreatedAt / LastModifiedAt)
                if (entry.Entity is IAuditableEntity auditable)
                {
                    if (entry.State == EntityState.Added)
                    {
                        auditable.CreatedAt = DateTime.UtcNow;
                        auditable.CreatedBy = userId;
                    }
                    else if (entry.State == EntityState.Modified || entry.HasChangedOwnedEntities())
                    {
                        auditable.LastModifiedAt = DateTime.UtcNow;
                        auditable.LastModifiedBy = userId;
                    }
                }

                // --- AUDIT LOGGING: Whitelist approach ---
                var entityType = entry.Entity.GetType();
                var auditableAttr = entityType.GetCustomAttribute<AuditableAttribute>();
                if (auditableAttr == null)
                    continue;

                if (entry.State == EntityState.Detached || entry.State == EntityState.Unchanged)
                    continue;

                bool wasSoftDeleted = softDeletedEntries.Contains(entry.Entity);

                var auditEntry = new AuditEntry(entry)
                {
                    TableName = entityType.Name,
                    UserId = userId ?? Guid.Empty,
                    Category = auditableAttr.Category,
                    CorrelationId = _correlationContext.CorrelationId,
                    RequestPath = _correlationContext.RequestPath,
                    SourceIp = _correlationContext.SourceIp,
                    UserAgent = _correlationContext.UserAgent
                };

                // If this was originally a hard-delete that we converted to soft-delete,
                // force the audit type to Delete regardless of current EntityState.Modified
                if (wasSoftDeleted)
                {
                    auditEntry.AuditType = App.Domain.Enums.AuditType.Delete;
                }

                auditEntries.Add(auditEntry);

                foreach (var property in entry.Properties)
                {
                    string propertyName = property.Metadata.Name;

                    if (property.Metadata.IsPrimaryKey())
                    {
                        auditEntry.KeyValues[propertyName] = property.CurrentValue;
                        continue;
                    }

                    var propInfo = property.Metadata.PropertyInfo;
                    if (propInfo != null && propInfo.GetCustomAttribute<NotAuditableAttribute>() != null)
                        continue;

                    if (FrameworkPropertyExclusions.Contains(propertyName))
                        continue;

                    if (wasSoftDeleted)
                    {
                        // Soft delete: capture old values for all non-excluded properties
                        auditEntry.OldValues[propertyName] = property.OriginalValue;

                        // Capture the new soft-delete state values explicitly
                        if (propertyName == "IsDeleted")
                            auditEntry.NewValues[propertyName] = true;
                        else if (propertyName == "DeletedAt")
                            auditEntry.NewValues[propertyName] = DateTime.UtcNow;
                        else if (propertyName == "DeletedBy")
                            auditEntry.NewValues[propertyName] = userId;
                        else if (property.IsModified)
                            auditEntry.NewValues[propertyName] = property.CurrentValue;
                    }
                    else
                    {
                        switch (entry.State)
                        {
                            case EntityState.Added:
                                auditEntry.AuditType = App.Domain.Enums.AuditType.Create;
                                auditEntry.NewValues[propertyName] = property.CurrentValue;
                                break;

                            case EntityState.Deleted:
                                auditEntry.AuditType = App.Domain.Enums.AuditType.Delete;
                                auditEntry.OldValues[propertyName] = property.OriginalValue;
                                break;

                            case EntityState.Modified:
                                if (property.IsModified)
                                {
                                    auditEntry.ChangedColumns.Add(propertyName);
                                    auditEntry.AuditType = App.Domain.Enums.AuditType.Update;
                                    auditEntry.OldValues[propertyName] = property.OriginalValue;
                                    auditEntry.NewValues[propertyName] = property.CurrentValue;
                                }
                                break;
                        }
                    }
                }
            }

            var entriesWithChanges = auditEntries.Where(_ => _.HasChanges).ToList();

            // Build and attach outbox messages IN THE SAME TRANSACTION as the business data.
            // This ensures atomicity: business data + audit evidence commit together or rollback together.
            foreach (var auditEntry in entriesWithChanges)
            {
                var trail = auditEntry.ToAudit();
                outboxMessages.Add(new AuditOutboxMessage
                {
                    Payload = System.Text.Json.JsonSerializer.Serialize(trail),
                    OccurredOn = DateTime.UtcNow
                });
            }

            if (outboxMessages.Count > 0)
            {
                context.Set<AuditOutboxMessage>().AddRange(outboxMessages);
                // NO SaveChanges here — these messages share the same change tracker
                // and will be persisted when the caller's SaveChanges completes.
            }

            return entriesWithChanges;
        }

        private async Task OnAfterSaveChanges(DbContext? context, List<AuditEntry> auditEntries)
        {
            if (context == null || auditEntries == null || auditEntries.Count == 0) return;

            // Refresh PK values after insert (e.g., identity columns or DB-generated GUIDs).
            // The outbox messages were already persisted in the primary transaction;
            // this pass only updates in-memory entries that the worker will serialize later.
            // NOTE: If the PK was database-generated, the worker deserializes from the
            // already-persisted outbox payload which contains the pre-insert key snapshot.
            // For entities with client-generated GUIDs (like this codebase), the PK is already correct.
            foreach (var auditEntry in auditEntries)
            {
                foreach (var prop in auditEntry.Entry.Properties.Where(p => p.Metadata.IsPrimaryKey()))
                {
                    auditEntry.KeyValues[prop.Metadata.Name] = prop.CurrentValue;
                }
            }

            await Task.CompletedTask;
        }

        private static bool IsOwnedByAny(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry, HashSet<object> softDeletedEntries)
        {
            var currentType = entry.Metadata;
            while (currentType != null && currentType.IsOwned())
            {
                var ownership = currentType.FindOwnership();
                if (ownership == null) break;

                var principalClrType = ownership.PrincipalEntityType.ClrType;
                foreach (var softDeleted in softDeletedEntries)
                {
                    if (principalClrType.IsInstanceOfType(softDeleted))
                        return true;
                }

                currentType = ownership.PrincipalEntityType;
            }

            return false;
        }
    }

    public static class Extensions
    {
        public static bool HasChangedOwnedEntities(this Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry) =>
            entry.References.Any(r =>
                r.TargetEntry != null &&
                r.TargetEntry.Metadata.IsOwned() &&
                (r.TargetEntry.State == EntityState.Added || r.TargetEntry.State == EntityState.Modified));
    }
}
