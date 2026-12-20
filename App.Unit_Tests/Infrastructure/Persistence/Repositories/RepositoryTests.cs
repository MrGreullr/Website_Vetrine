using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Auditing;
using App.Domain.Interfaces;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using App.Infrastructure.Persistence.Interceptors;
using App.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using NSubstitute;
using Xunit;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace App.Unit_Tests.Infrastructure.Repositories
{
    public class TestDbContext : ApplicationDbContext
    {
        public TestDbContext(DbContextOptions<ApplicationDbContext> options, IConfiguration configuration)
            : base(options, configuration)
        {
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<RepositoryTests.TestEntity>();
            modelBuilder.Entity<RepositoryTests.NonSoftDeletableEntity>();

            // Fixes the CompositeKeyEntity tracking setup
            modelBuilder.Entity<RepositoryTests.CompositeKeyEntity>()
                .HasKey(c => new { c.FirstId, c.SecondId });
        }
    }

    public class RepositoryTests
    {
        private readonly TestDbContext _context;
        private readonly Repository<TestEntity> _repository;

        public RepositoryTests()
        {
            var config = Substitute.For<IConfiguration>();
            config["SecuritySettings:EncryptionKey"].Returns("12345678901234567890123456789012");

            var currentUserServiceMock = Substitute.For<ICurrentUserService>();
            currentUserServiceMock.UserId.Returns(Guid.NewGuid());

            var correlationContextMock = Substitute.For<ICorrelationContext>();
            correlationContextMock.CorrelationId.Returns(Guid.NewGuid().ToString());

            var auditInterceptor = new AuditableEntityInterceptor(currentUserServiceMock, correlationContextMock);

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .AddInterceptors(auditInterceptor)
                .Options;

            _context = new TestDbContext(options, config);
            _repository = new Repository<TestEntity>(_context);
        }

        [Fact]
        public async Task GetByIdAsync_ExistingId_ReturnsEntity()
        {
            var entity = new TestEntity { Name = "Test" };
            await _repository.AddAsync(entity);
            await _repository.SaveChangesAsync();

            var result = await _repository.GetByIdAsync(entity.Id);

            result.Should().NotBeNull();
            result!.Id.Should().Be(entity.Id);
            result.Name.Should().Be("Test");
        }

        [Fact]
        public async Task GetByIdAsync_AsNoTrackingTrue_EntityIsNotTracked()
        {
            var entity = new TestEntity { Name = "TrackTest" };
            await _repository.AddAsync(entity);
            await _repository.SaveChangesAsync();

            var result = await _repository.GetByIdAsync(entity.Id, asNoTracking: true);

            result.Should().NotBeNull();
            _context.Entry(result!).State.Should().Be(EntityState.Detached);
        }

        [Fact]
        public async Task GetByIdAsync_AsNoTrackingOnCompositeKey_ThrowsInvalidOperationException()
        {
            var compositeRepo = new Repository<CompositeKeyEntity>(_context);

            Func<Task> act = async () => await compositeRepo.GetByIdAsync(Guid.NewGuid(), asNoTracking: true);

            await act.Should().ThrowAsync<InvalidOperationException>()
                .WithMessage("*must have exactly one primary key*");
        }

        [Fact]
        public async Task GetAllAsync_ReturnsAllEntities()
        {
            await _repository.AddAsync(new TestEntity { Name = "One" });
            await _repository.AddAsync(new TestEntity { Name = "Two" });
            await _repository.SaveChangesAsync();

            var result = await _repository.GetAllAsync();

            result.Should().HaveCount(2);
            result.Select(e => e.Name).Should().Contain(new[] { "One", "Two" });
        }

        [Fact]
        public async Task FindAsync_WithPredicate_FiltersCorrectly()
        {
            await _repository.AddAsync(new TestEntity { Name = "Alice" });
            await _repository.AddAsync(new TestEntity { Name = "Bob" });
            await _repository.SaveChangesAsync();

            var result = await _repository.FindAsync(e => e.Name == "Alice");

            result.Should().HaveCount(1);
            result[0].Name.Should().Be("Alice");
        }

        [Fact]
        public async Task AddAsync_DoesNotSaveToDatabaseUntilSaveChangesAsync()
        {
            var entity = new TestEntity { Name = "Unsaved" };

            await _repository.AddAsync(entity);

            var existsInDb = await _context.Set<TestEntity>().AsNoTracking().FirstOrDefaultAsync(e => e.Id == entity.Id);
            existsInDb.Should().BeNull();

            await _repository.SaveChangesAsync();

            var savedInDb = await _context.Set<TestEntity>().AsNoTracking().FirstOrDefaultAsync(e => e.Id == entity.Id);
            savedInDb.Should().NotBeNull();
        }

        [Fact]
        public async Task UpdateAsync_DoesNotSaveToDatabaseUntilSaveChangesAsync()
        {
            var entity = new TestEntity { Name = "Original" };
            await _repository.AddAsync(entity);
            await _repository.SaveChangesAsync();

            entity.Name = "Updated";
            await _repository.UpdateAsync(entity);

            var dbEntityBeforeSave = await _context.Set<TestEntity>().AsNoTracking().FirstOrDefaultAsync(e => e.Id == entity.Id);
            dbEntityBeforeSave!.Name.Should().Be("Original");

            await _repository.SaveChangesAsync();

            var dbEntityAfterSave = await _context.Set<TestEntity>().AsNoTracking().FirstOrDefaultAsync(e => e.Id == entity.Id);
            dbEntityAfterSave!.Name.Should().Be("Updated");
        }

        [Fact]
        public async Task DeleteAsync_WithSaveChangesAsync_HardDeletesEntity()
        {
            var hardRepo = new Repository<NonSoftDeletableEntity>(_context);
            var entity = new NonSoftDeletableEntity { Name = "ToDelete" };

            await hardRepo.AddAsync(entity);
            await hardRepo.SaveChangesAsync();

            var deleted = await hardRepo.DeleteAsync(entity.Id);
            deleted.Should().BeTrue();

            await hardRepo.SaveChangesAsync();

            var fromDb = await _context.Set<NonSoftDeletableEntity>().FindAsync(entity.Id);
            fromDb.Should().BeNull();
        }

        [Fact]
        public async Task SoftDeleteAsync_ForSoftDeletableEntity_SetsIsDeletedAndSaves()
        {
            var entity = new TestEntity { Name = "SoftDeleteMe" };
            await _repository.AddAsync(entity);
            await _repository.SaveChangesAsync();

            var result = await _repository.SoftDeleteAsync(entity.Id);
            result.Should().BeTrue();

            await _repository.SaveChangesAsync();

            var fromDb = await _context.Set<TestEntity>().FindAsync(entity.Id);
            fromDb.Should().NotBeNull();
            fromDb!.IsDeleted.Should().BeTrue();
        }

        [Fact]
        public async Task SoftDeleteAsync_ForNonSoftDeletableEntity_ThrowsInvalidOperationException()
        {
            var hardRepo = new Repository<NonSoftDeletableEntity>(_context);
            var entity = new NonSoftDeletableEntity { Name = "Hard" };

            await hardRepo.AddAsync(entity);
            await hardRepo.SaveChangesAsync();

            Func<Task> action = async () => await hardRepo.SoftDeleteAsync(entity.Id);

            await action.Should().ThrowAsync<InvalidOperationException>()
                .WithMessage("*does not implement ISoftDeletable*");
        }

        [Fact]
        public async Task ExistsAsync_WhenEntityMatchesPredicate_ReturnsTrue()
        {
            await _repository.AddAsync(new TestEntity { Name = "Exists" });
            await _repository.SaveChangesAsync();

            var result = await _repository.ExistsAsync(e => e.Name == "Exists");

            result.Should().BeTrue();
        }

        [Fact]
        public async Task CountAsync_WithPredicate_CountsFiltered()
        {
            await _repository.AddAsync(new TestEntity { Name = "Match" });
            await _repository.AddAsync(new TestEntity { Name = "NoMatch" });
            await _repository.SaveChangesAsync();

            var result = await _repository.CountAsync(e => e.Name == "Match");

            result.Should().Be(1);
        }

        [Fact]
        public async Task GetPagedAsync_ReturnsCorrectPageWithMetadata()
        {
            for (int i = 1; i <= 25; i++)
            {
                await _repository.AddAsync(new TestEntity { Name = $"Entity{i}" });
            }
            await _repository.SaveChangesAsync();

            var result = await _repository.GetPagedAsync(page: 2, pageSize: 10);

            result.Items.Should().HaveCount(10);
            result.Page.Should().Be(2);
            result.PageSize.Should().Be(10);
            result.TotalCount.Should().Be(25);
            result.TotalPages.Should().Be(3);
            result.HasPreviousPage.Should().BeTrue();
            result.HasNextPage.Should().BeTrue();
        }

        [Fact]
        public async Task GetPagedAsync_PageSizeExceeds100_ClampsTo100()
        {
            for (int i = 1; i <= 150; i++)
            {
                await _repository.AddAsync(new TestEntity { Name = $"Entity{i}" });
            }
            await _repository.SaveChangesAsync();

            var result = await _repository.GetPagedAsync(page: 1, pageSize: 200);

            result.PageSize.Should().Be(100);
            result.Items.Should().HaveCount(100);
        }

        [Fact]
        public async Task AsQueryable_ReturnsQueryableForLinqOperations()
        {
            await _repository.AddAsync(new TestEntity { Name = "A", Score = 10 });
            await _repository.AddAsync(new TestEntity { Name = "B", Score = 20 });
            await _repository.SaveChangesAsync();

            var query = _repository.AsQueryable();
            var sum = await query.Where(e => e.Score > 5).SumAsync(e => e.Score);

            sum.Should().Be(30);
        }

        // ============================================================================
        // Test Entities
        // ============================================================================

        public class TestEntity : BaseEntity, ISoftDeletable
        {
            public string Name { get; set; } = string.Empty;
            public int Score { get; set; }
            public bool IsDeleted { get; set; }
            public DateTime? DeletedAt { get; set; }
            public Guid? DeletedBy { get; set; }
        }

        public class NonSoftDeletableEntity : BaseEntity
        {
            public string Name { get; set; } = string.Empty;
        }

        public class CompositeKeyEntity
        {
            public Guid FirstId { get; set; }
            public Guid SecondId { get; set; }
        }
    }
}