using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Moq;
using App.Application.Interfaces;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Auditing;
using App.Domain.Entities;
using App.Domain.Entities.Catalog;
using App.Domain.Enums;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using App.Infrastructure.Persistence.Interceptors;
using System;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;
using FluentAssertions;

namespace App.Unit_Tests.Infrastructure.Audit
{
    public class AuditPipelineIntegrationTests : IAsyncLifetime
    {
        private readonly SqliteConnection _connection;
        private readonly Mock<ICurrentUserService> _currentUserMock;
        private readonly Mock<ICorrelationContext> _correlationMock;
        private readonly AuditableEntityInterceptor _interceptor;
        private readonly Mock<IConfiguration> _configMock;

        public AuditPipelineIntegrationTests()
        {
            _connection = new SqliteConnection("DataSource=:memory:");
            _currentUserMock = new Mock<ICurrentUserService>();
            _correlationMock = new Mock<ICorrelationContext>();
            _configMock = new Mock<IConfiguration>();

            _currentUserMock.Setup(x => x.UserId).Returns(Guid.Parse("11111111-1111-1111-1111-111111111111"));
            _correlationMock.Setup(x => x.CorrelationId).Returns("test-correlation-id");
            _correlationMock.Setup(x => x.RequestPath).Returns("/api/test");
            _correlationMock.Setup(x => x.SourceIp).Returns("127.0.0.1");
            _correlationMock.Setup(x => x.UserAgent).Returns("TestAgent/1.0");

            _configMock
                .Setup(x => x["SecuritySettings:EncryptionKey"])
                .Returns("12345678901234567890123456789012");

            _interceptor = new AuditableEntityInterceptor(_currentUserMock.Object, _correlationMock.Object);
        }

        public async ValueTask InitializeAsync()
        {
            await _connection.OpenAsync();
        }

        public async ValueTask DisposeAsync()
        {
            await _connection.DisposeAsync();
        }

        private ApplicationDbContext CreateContext()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(_connection)
                .AddInterceptors(_interceptor)
                .Options;

            return new ApplicationDbContext(options, _configMock.Object);
        }

        [Fact]
        public async Task FullPipeline_CreateUpdateSoftDelete_ProducesCorrectAuditRecords()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var tenantId = Guid.NewGuid();
            var itemId = Guid.NewGuid();

            // ── ACT: CREATE ──
            var item = new CatalogItem
            {
                Id = itemId,
                TenantId = tenantId,
                Name = "Original Title",
                ShortDescription = "Original Description",
                Location = "Alger",
                Status = "En Construction"
            };

            context.CatalogItems.Add(item);
            await context.SaveChangesAsync();

            // Process outbox → AuditTrail
            await ProcessOutboxAsync(context);

            // Assert CREATE
            var createAudit = await context.AuditTrails.FirstOrDefaultAsync();
            Assert.NotNull(createAudit);
            Assert.Equal(AuditType.Create, createAudit.AuditType);
            Assert.Equal("CatalogItem", createAudit.TableName);
            Assert.Equal(itemId.ToString(), createAudit.PrimaryKey);
            Assert.Contains("Original Title", createAudit.NewValues);
            Assert.Null(createAudit.OldValues);
            Assert.Equal("test-correlation-id", createAudit.CorrelationId);
            Assert.Equal("/api/test", createAudit.RequestPath);

            // Clean audit trail for next phase
            context.AuditTrails.RemoveRange(context.AuditTrails);
            await context.SaveChangesAsync();

            // ── ACT: UPDATE ──
            item.Name = "Updated Title";
            await context.SaveChangesAsync();

            await ProcessOutboxAsync(context);

            // Assert UPDATE
            var updateAudit = await context.AuditTrails.FirstOrDefaultAsync();
            Assert.NotNull(updateAudit);
            Assert.Equal(AuditType.Update, updateAudit.AuditType);
            Assert.Contains("Name", updateAudit.AffectedColumns);
            Assert.Contains("Original Title", updateAudit.OldValues);
            Assert.Contains("Updated Title", updateAudit.NewValues);

            // Clean audit trail for next phase
            context.AuditTrails.RemoveRange(context.AuditTrails);
            await context.SaveChangesAsync();

            // ── ACT: SOFT DELETE ──
            context.CatalogItems.Remove(item);
            await context.SaveChangesAsync();

            await ProcessOutboxAsync(context);

            // Assert DELETE (soft-delete must be recorded as Delete, NOT Update)
            var deleteAudit = await context.AuditTrails.FirstOrDefaultAsync();
            Assert.NotNull(deleteAudit);
            Assert.Equal(AuditType.Delete, deleteAudit.AuditType);
            Assert.Contains("Updated Title", deleteAudit.OldValues);
            Assert.Contains("\"IsDeleted\":true", deleteAudit.NewValues);
        }

        [Fact]
        public async Task SoftDelete_CatalogItem_WithOwnedJsonSpecs_ShouldSucceedWithoutOrdinalError()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var project = new CatalogItem
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.NewGuid(),
                Name = "Test Catalog Item",
                ShortDescription = "Test Residence",
                Location = "Alger",
                Status = "Disponible",
                Materials = new ItemSpecifications
                {
                    MainSpecs = new List<ItemSpecification>
                    {
                        new() { IconName = "Gem", Title = "Marbre Thassos", Description = "Importation directe" },
                        new() { IconName = "Shield", Title = "Menuiserie Schuco", Description = "Triple vitrage" }
                    },
                    TechHighlights = new List<ItemSpecification>
                    {
                        new() { IconName = "Cpu", Title = "Domotique Legrand", Description = "Contrôle à distance" }
                    }
                },
                Vision = new ItemOverview
                {
                    Headline = "Vision Test",
                    Images = new List<OverviewImage>
                    {
                        new() { Title = "Façade", Category = "Exterior" }
                    }
                },
                Stats = new List<ItemStat>
                {
                    new() { Label = "Surface", Value = "12000m²" }
                }
            };

            context.CatalogItems.Add(project);
            await context.SaveChangesAsync();

            // Act - Soft delete via context.Remove as done by Repository.DeleteAsync
            context.CatalogItems.Remove(project);
            var act = () => context.SaveChangesAsync();

            // Assert
            await act.Should().NotThrowAsync();
            var deletedInDb = await context.CatalogItems.IgnoreQueryFilters().FirstOrDefaultAsync(p => p.Id == project.Id);
            Assert.NotNull(deletedInDb);
            Assert.True(deletedInDb.IsDeleted);
            Assert.NotNull(deletedInDb.DeletedAt);
        }

        [Fact]
        public async Task Whitelist_NonAuditableEntity_DoesNotProduceAuditRecords()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            // JwtBlacklist does NOT have [Auditable]
            var blacklistedToken = new JwtBlacklist
            {
                Id = Guid.NewGuid(),
                TokenId = Guid.NewGuid().ToString("N"),
                ExpiryDate = DateTime.UtcNow.AddHours(1)
            };

            // Act
            context.JwtBlacklists.Add(blacklistedToken);
            await context.SaveChangesAsync();

            // Assert
            var outboxCount = await context.AuditOutboxMessages.CountAsync();
            Assert.Equal(0, outboxCount);
        }

        [Fact]
        public async Task AuditableUserAccount_ExcludesNotAuditableAndFrameworkSecrets()
        {
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var user = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = "operator@example.com",
                Email = "operator@example.com",
                FirstName = "Jane",
                LastName = "Operator",
                PasswordHash = "SECRET_HASH",
                SecurityStamp = "SECRET_STAMP",
                RefreshToken = "SECRET_REFRESH_TOKEN"
            };

            context.Users.Add(user);
            await context.SaveChangesAsync();
            await ProcessOutboxAsync(context);

            var audit = await context.AuditTrails.FirstOrDefaultAsync();
            Assert.NotNull(audit);
            Assert.Equal("ApplicationUser", audit.TableName);
            Assert.DoesNotContain("SECRET_HASH", audit.NewValues);
            Assert.DoesNotContain("SECRET_STAMP", audit.NewValues);
            Assert.DoesNotContain("SECRET_REFRESH_TOKEN", audit.NewValues);
        }

        [Fact]
        public async Task PropertyExclusion_FrameworkProperties_AreNotCaptured()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var item = new CatalogItem
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.NewGuid(),
                Name = "Test Title",
                ShortDescription = "Test Description",
                Location = "Alger"
            };

            // Act
            context.CatalogItems.Add(item);
            await context.SaveChangesAsync();

            await ProcessOutboxAsync(context);

            // Assert
            var audit = await context.AuditTrails.FirstOrDefaultAsync();
            Assert.NotNull(audit);
            Assert.NotNull(audit.NewValues);

            // Framework / Identity properties must NOT appear in the captured values
            Assert.DoesNotContain("ConcurrencyStamp", audit.NewValues);
            Assert.DoesNotContain("SecurityStamp", audit.NewValues);
            Assert.DoesNotContain("\"CreatedAt\"", audit.NewValues);
            Assert.DoesNotContain("\"CreatedBy\"", audit.NewValues);
            Assert.DoesNotContain("\"LastModifiedAt\"", audit.NewValues);
            Assert.DoesNotContain("\"LastModifiedBy\"", audit.NewValues);
        }

        [Fact]
        public async Task SoftDelete_CapturesExplicitStateInNewValues()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var item = new CatalogItem
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.NewGuid(),
                Name = "To Be Deleted",
                ShortDescription = "This item will be soft-deleted",
                Location = "Alger"
            };

            context.CatalogItems.Add(item);
            await context.SaveChangesAsync();
            await ProcessOutboxAsync(context);

            context.AuditTrails.RemoveRange(context.AuditTrails);
            await context.SaveChangesAsync();

            // Act
            context.CatalogItems.Remove(item);
            await context.SaveChangesAsync();

            await ProcessOutboxAsync(context);

            // Assert
            var deleteAudit = await context.AuditTrails.FirstOrDefaultAsync();
            Assert.NotNull(deleteAudit);
            Assert.Equal(AuditType.Delete, deleteAudit.AuditType);

            // OldValues must contain the original business data
            Assert.Contains("To Be Deleted", deleteAudit.OldValues);

            // NewValues must contain the soft-delete state markers
            Assert.Contains("\"IsDeleted\":true", deleteAudit.NewValues);
            Assert.Contains("\"DeletedAt\"", deleteAudit.NewValues);
            Assert.Contains("\"DeletedBy\"", deleteAudit.NewValues);
        }

        [Fact]
        public async Task OutboxMessages_ShareSameTransactionAsBusinessData()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var item = new CatalogItem
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.NewGuid(),
                Name = "Transactional Item",
                ShortDescription = "Tests atomic outbox persistence",
                Location = "Alger"
            };

            // Act
            context.CatalogItems.Add(item);
            await context.SaveChangesAsync();

            // Assert — outbox must exist immediately after SaveChanges
            var outboxMessages = await context.AuditOutboxMessages.ToListAsync();
            Assert.Single(outboxMessages);

            var payload = outboxMessages[0].Payload;
            Assert.Contains("Transactional Item", payload);

            // Fix: Check for the serialized integer value of AuditType.Create (which is 1)
            Assert.Contains("\"AuditType\":1", payload);

            // Verify the outbox message has NOT been processed yet
            Assert.Null(outboxMessages[0].ProcessedOn);
        }

        [Fact]
        public async Task ServerAuditService_QueryWithUnspecifiedDateTimeKinds_SucceedsWithoutError()
        {
            // Arrange
            using var context = CreateContext();
            await context.Database.EnsureCreatedAsync();

            var project = new CatalogItem
            {
                Id = Guid.NewGuid(),
                TenantId = Guid.NewGuid(),
                Name = "Unspecified Kind Test Project",
                ShortDescription = "Test",
                Location = "Alger"
            };
            context.CatalogItems.Add(project);
            await context.SaveChangesAsync();
            await ProcessOutboxAsync(context);

            var dbContextFactoryMock = new Mock<IDbContextFactory<ApplicationDbContext>>();
            dbContextFactoryMock.Setup(f => f.CreateDbContextAsync(It.IsAny<CancellationToken>()))
                .ReturnsAsync(CreateContext());

            var memoryCache = new Microsoft.Extensions.Caching.Memory.MemoryCache(new Microsoft.Extensions.Caching.Memory.MemoryCacheOptions());
            var logger = Mock.Of<Microsoft.Extensions.Logging.ILogger<App.Infrastructure.Services.Auditing.ServerAuditService>>();

            var auditService = new App.Infrastructure.Services.Auditing.ServerAuditService(
                dbContextFactoryMock.Object,
                memoryCache,
                logger);

            // Create dates with explicitly Unspecified kind (such as when deserialized from "2026-10-12")
            var unspecStart = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Unspecified);
            var unspecEnd = new DateTime(2026, 12, 31, 23, 59, 59, DateTimeKind.Unspecified);

            var filter = new App.Application.DTOs.Auditing.AuditFilterDto
            {
                StartDate = unspecStart,
                EndDate = unspecEnd,
                PageNumber = 1,
                PageSize = 10
            };

            // Act
            var result = await auditService.GetSystemAuditsAsync(filter);

            // Assert
            Assert.NotNull(result);
            Assert.NotEmpty(result.Items);
        }

        private static async Task ProcessOutboxAsync(ApplicationDbContext context)
        {
            var messages = await context.Set<AuditOutboxMessage>().ToListAsync();
            foreach (var msg in messages)
            {
                var trail = JsonSerializer.Deserialize<AuditTrail>(msg.Payload);
                if (trail != null)
                {
                    context.AuditTrails.Add(trail);
                }
                context.AuditOutboxMessages.Remove(msg);
            }
            await context.SaveChangesAsync();
        }
    }
}