using App.Application.DTOs.Catalog;
using App.Application.Interfaces;
using App.Application.Interfaces.Auditing;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities.Catalog;
using App.Infrastructure.Persistence;
using App.Infrastructure.Persistence.Interceptors;
using App.Infrastructure.Repositories;
using App.Infrastructure.Services.Catalog;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Moq;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Catalog
{
    public class CatalogGalleryTests
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly IRepository<CatalogItem> _projectRepo;
        private readonly IRepository<ItemVariant> _unitRepo;
        private readonly CatalogItemService _service;

        public CatalogGalleryTests()
        {
            var inMemorySettings = new Dictionary<string, string?>
            {
                ["SecuritySettings:EncryptionKey"] = "12345678901234567890123456789012"
            };
            var config = new ConfigurationBuilder().AddInMemoryCollection(inMemorySettings).Build();

            var currentUserService = new Mock<ICurrentUserService>();
            currentUserService.Setup(x => x.UserId).Returns(Guid.NewGuid());
            var correlationContext = new Mock<ICorrelationContext>();
            var interceptor = new AuditableEntityInterceptor(currentUserService.Object, correlationContext.Object);

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .AddInterceptors(interceptor)
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .ConfigureWarnings(x => x.Ignore(InMemoryEventId.TransactionIgnoredWarning))
                .Options;

            _dbContext = new ApplicationDbContext(options, config);
            _projectRepo = new Repository<CatalogItem>(_dbContext);
            _unitRepo = new Repository<ItemVariant>(_dbContext);
            _service = new CatalogItemService(_projectRepo, _unitRepo, _dbContext);
        }

        [Fact]
        public async Task UpdateProjectAsync_GalleryAndVisionImages_ShouldPersistModificationsAccurately()
        {
            // Arrange
            var g1 = Guid.NewGuid();
            var g2 = Guid.NewGuid();
            var g3 = Guid.NewGuid();

            var project = new CatalogItem
            {
                Id = Guid.NewGuid(),
                Name = "Test Item Gallery",
                Developer = "Enterprise Platform",
                Location = "Demo Location",
                DeliveryDate = "2026",
                Status = "Active",
                ShortDescription = "Description",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                GalleryMediaAssetIds = new List<Guid> { g1, g2, g3 },
                Vision = new ItemOverview
                {
                    Headline = "Vision Initiale",
                    Images = new List<OverviewImage>
                    {
                        new() { MediaAssetId = g1, Title = "Photo 1", Category = "General" },
                        new() { MediaAssetId = g2, Title = "Photo 2", Category = "Details" }
                    }
                },
                Materials = new ItemSpecifications(),
                Stats = new List<ItemStat>()
            };

            await _projectRepo.AddAsync(project);
            await _projectRepo.SaveChangesAsync();

            // Act: Admin removes g1, keeps g2, adds g4 to gallery; updates vision images accordingly
            var g4 = Guid.NewGuid();
            var updateDto = new UpdateCatalogItemDto(
                project.Id,
                project.Name,
                project.Developer,
                project.Location,
                project.DeliveryDate,
                project.Status,
                project.ShortDescription,
                project.IsActive,
                null,
                new List<Guid> { g2, g4 },
                new List<StatDto>(),
                new CreateOverviewDto(
                    "Vision Mise à Jour",
                    new List<string> { "Nouveau paragraphe" },
                    "Quote",
                    "Author",
                    new List<CreateOverviewImageDto>
                    {
                        new(g2, "Alt 2", "Photo 2", "Details", "h-64"),
                        new(g4, "Alt 4", "Photo 4", "General", "h-64")
                    }
                ),
                new CreateSpecificationsDto(new(), new()),
                false,
                new List<string>()
            );

            var result = await _service.UpdateProjectAsync(updateDto);

            // Assert
            result.Should().NotBeNull();
            result!.GalleryMediaAssetIds.Should().HaveCount(2);
            result.GalleryMediaAssetIds.Should().Contain(g2);
            result.GalleryMediaAssetIds.Should().Contain(g4);
            result.GalleryMediaAssetIds.Should().NotContain(g1);

            result.Vision.Images.Should().HaveCount(2);
            result.Vision.Images.Select(i => i.MediaAssetId).Should().Contain(g2);
            result.Vision.Images.Select(i => i.MediaAssetId).Should().Contain(g4);
            result.Vision.Images.Select(i => i.MediaAssetId).Should().NotContain(g1);
        }
    }
}
