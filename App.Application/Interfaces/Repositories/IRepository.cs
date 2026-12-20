using App.Application.Common.Models;
using System.Linq.Expressions;

namespace App.Application.Interfaces.Repositories
{
    /// <summary>
    /// Generic repository abstraction for aggregate-root entities.
    /// 
    /// CRITICAL: Add/Update/Delete operations do NOT call SaveChanges.
    /// The caller (Application Service) is responsible for calling SaveChangesAsync
    /// to enable batched transactions (unit-of-work).
    /// </summary>
    public interface IRepository<T> where T : class
    {
        /// <summary>
        /// Returns an IQueryable for the entity set, enabling complex LINQ queries
        /// (filtering, sorting, projection, aggregation) in the Application layer.
        /// </summary>
        IQueryable<T> AsQueryable(bool asNoTracking = false, bool ignoreQueryFilters = false);

        Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default);
        Task<T?> GetByIdAsync(Guid id, bool asNoTracking, CancellationToken ct = default);
        Task<T?> GetByIdAsync(Guid id, bool asNoTracking, bool ignoreQueryFilters, CancellationToken ct = default);
        Task<List<T>> GetAllAsync(CancellationToken ct = default);
        Task<List<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);

        /// <summary>
        /// Adds the entity to the change tracker. Does NOT call SaveChanges.
        /// </summary>
        Task AddAsync(T entity, CancellationToken ct = default);

        /// <summary>
        /// Attaches the entity as Modified. Does NOT call SaveChanges.
        /// </summary>
        Task UpdateAsync(T entity, CancellationToken ct = default);

        /// <summary>
        /// Hard-deletes the entity by Id. Does NOT call SaveChanges.
        /// </summary>
        Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);

        /// <summary>
        /// Permanently hard-deletes the entity by Id, ignoring any global query filters.
        /// Does NOT call SaveChanges.
        /// </summary>
        Task<bool> HardDeleteAsync(Guid id, CancellationToken ct = default);

        /// <summary>
        /// Soft-deletes the entity if it implements ISoftDeletable.
        /// Does NOT call SaveChanges.
        /// </summary>
        Task<bool> SoftDeleteAsync(Guid id, CancellationToken ct = default);

        Task<bool> ExistsAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);
        Task<int> CountAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default);

        /// <summary>
        /// Paginated query with optional predicate.
        /// </summary>
        Task<PagedResult<T>> GetPagedAsync(
            int page,
            int pageSize,
            Expression<Func<T, bool>>? predicate = null,
            CancellationToken ct = default);

        /// <summary>
        /// Explicit unit-of-work commit. Must be called by the Application Service
        /// after one or more Add/Update/Delete operations.
        /// </summary>
        Task<int> SaveChangesAsync(CancellationToken ct = default);
    }
}
