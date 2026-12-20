using App.Application.Common.Models;
using App.Application.Interfaces.Repositories;
using App.Domain.Interfaces;
using App.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace App.Infrastructure.Repositories
{
    public class Repository<T> : IRepository<T> where T : class
    {
        private readonly ApplicationDbContext _context;

        public Repository(ApplicationDbContext context)
        {
            _context = context;
        }

        public IQueryable<T> AsQueryable(bool asNoTracking = false, bool ignoreQueryFilters = false)
        {
            var query = _context.Set<T>().AsQueryable();
            if (ignoreQueryFilters)
                query = query.IgnoreQueryFilters();
            return asNoTracking ? query.AsNoTracking() : query;
        }

        public async Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default)
        {
            var entity = await _context.Set<T>().FindAsync(new object[] { id }, ct);
            if (entity is ISoftDeletable { IsDeleted: true })
                return null;

            return entity;
        }

        public Task<T?> GetByIdAsync(Guid id, bool asNoTracking, CancellationToken ct = default)
        {
            return GetByIdAsync(id, asNoTracking, ignoreQueryFilters: false, ct);
        }

        public async Task<T?> GetByIdAsync(Guid id, bool asNoTracking, bool ignoreQueryFilters, CancellationToken ct = default)
        {
            if (!asNoTracking && !ignoreQueryFilters)
                return await GetByIdAsync(id, ct);

            var entityType = _context.Model.FindEntityType(typeof(T));
            var primaryKeys = entityType?.FindPrimaryKey()?.Properties;

            if (primaryKeys == null || primaryKeys.Count != 1)
                throw new InvalidOperationException($"Entity '{typeof(T).Name}' must have exactly one primary key to use GetByIdAsync.");

            var keyName = primaryKeys.First().Name;

            var query = _context.Set<T>().AsQueryable();
            if (ignoreQueryFilters)
                query = query.IgnoreQueryFilters();
            if (asNoTracking)
                query = query.AsNoTracking();

            var entity = await query.FirstOrDefaultAsync(e => EF.Property<Guid>(e, keyName) == id, ct);
            if (entity is ISoftDeletable { IsDeleted: true } && !ignoreQueryFilters)
                return null;

            return entity;
        }

        public async Task<List<T>> GetAllAsync(CancellationToken ct = default)
        {
            return await _context.Set<T>().ToListAsync(ct);
        }

        public async Task<List<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default)
        {
            return await _context.Set<T>().Where(predicate).ToListAsync(ct);
        }

        public Task AddAsync(T entity, CancellationToken ct = default)
        {
            // Replaced AddAsync with Add for performance, as GUID/Identity generation doesn't require async IO
            _context.Set<T>().Add(entity);
            return Task.CompletedTask;
        }

        public Task UpdateAsync(T entity, CancellationToken ct = default)
        {
            var entry = _context.Entry(entity);
            if (entry.State == EntityState.Detached)
            {
                _context.Set<T>().Update(entity);
            }
            return Task.CompletedTask;
        }

        public async Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
        {
            var entity = await _context.Set<T>().FindAsync(new object[] { id }, ct);
            if (entity == null) return false;

            _context.Set<T>().Remove(entity);
            return true;
        }

        public async Task<bool> HardDeleteAsync(Guid id, CancellationToken ct = default)
        {
            var entityType = _context.Model.FindEntityType(typeof(T));
            var primaryKeys = entityType?.FindPrimaryKey()?.Properties;

            if (primaryKeys == null || primaryKeys.Count != 1)
                throw new InvalidOperationException($"Entity '{typeof(T).Name}' must have exactly one primary key to use HardDeleteAsync.");

            var keyName = primaryKeys.First().Name;

            var entity = await _context.Set<T>()
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(e => EF.Property<Guid>(e, keyName) == id, ct);

            if (entity == null) return false;

            _context.Set<T>().Remove(entity);
            return true;
        }

        public async Task<bool> SoftDeleteAsync(Guid id, CancellationToken ct = default)
        {
            var entity = await _context.Set<T>().FindAsync(new object[] { id }, ct);
            if (entity == null) return false;

            if (entity is not ISoftDeletable)
                throw new InvalidOperationException(
                    $"Entity '{typeof(T).Name}' does not implement ISoftDeletable. Use DeleteAsync for hard deletes.");

            // Removed manual mutation. Calling Remove() transitions state to Deleted. 
            // The AuditableEntityInterceptor will intercept this, flip it to Modified, and set the interface fields.
            _context.Set<T>().Remove(entity);
            return true;
        }

        public async Task<bool> ExistsAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default)
        {
            return await _context.Set<T>().AnyAsync(predicate, ct);
        }

        public async Task<int> CountAsync(Expression<Func<T, bool>>? predicate = null, CancellationToken ct = default)
        {
            var query = _context.Set<T>().AsQueryable();
            if (predicate != null)
                query = query.Where(predicate);

            return await query.CountAsync(ct);
        }

        public async Task<PagedResult<T>> GetPagedAsync(
            int page,
            int pageSize,
            Expression<Func<T, bool>>? predicate = null,
            CancellationToken ct = default)
        {
            if (page < 1) page = 1;
            if (pageSize < 1) pageSize = 10;
            if (pageSize > 100) pageSize = 100;

            var query = _context.Set<T>().AsQueryable();
            if (predicate != null)
                query = query.Where(predicate);

            var totalCount = await query.CountAsync(ct);
            var items = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct);

            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

            return new PagedResult<T>
            {
                Items = items,
                Page = page,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = totalPages
            };
        }

        public async Task<int> SaveChangesAsync(CancellationToken ct = default)
        {
            return await _context.SaveChangesAsync(ct);
        }
    }
}
