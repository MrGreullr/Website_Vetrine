using App.Application.Common.Models;
using App.Application.DTOs.Catalog;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities.Catalog;
using App.Infrastructure.Persistence;
using App.Infrastructure.Repositories;
using App.Infrastructure.Services.Catalog;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Xunit;
using Moq;
using App.Application.Interfaces;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Auditing;
using App.Infrastructure.Persistence.Interceptors;

namespace App.Unit_Tests.Infrastructure.Catalog
{
    public class CatalogItemServiceTests
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly IRepository<CatalogItem> _projectRepo;
        private readonly IRepository<ItemVariant> _unitRepo;
        private readonly CatalogItemService _service;

        public CatalogItemServiceTests()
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

        private async Task<CatalogItem> SeedProjectAsync(string name = "Test Project", bool isActive = true)
        {
            var project = new CatalogItem
            {
                Id = Guid.NewGuid(),
                Name = name,
                Developer = "Test Developer",
                Location = "Test City",
                DeliveryDate = "Q4 2026",
                Status = "Under Construction",
                ShortDescription = "Desc",
                IsActive = isActive,
                CreatedAt = DateTime.UtcNow,
                Vision = new ItemOverview(),
                Materials = new ItemSpecifications(),
                Stats = new List<ItemStat>()
            };

            await _projectRepo.AddAsync(project);
            await _projectRepo.SaveChangesAsync();
            return project;
        }

        [Fact]
        public async Task GetProjectsPagedAsync_ShouldReturnPagedItemsFilteredBySearchTerm()
        {
            // Arrange
            await SeedProjectAsync("Ocean Residence", true);
            await SeedProjectAsync("Mountain View", true);
            await SeedProjectAsync("Ocean Tower", false);

            // Act
            var result = await _service.GetProjectsPagedAsync(1, 10, "ocean");

            // Assert
            result.Should().NotBeNull();
            result.TotalCount.Should().Be(2);
            result.Items.All(i => i.Name.Contains("Ocean")).Should().BeTrue();
        }

        [Fact]
        public async Task GetProjectDetailsAsync_ExistingId_ShouldReturnItem()
        {
            // Arrange
            var seeded = await SeedProjectAsync("Specific Project");

            // Act
            var result = await _service.GetProjectDetailsAsync(seeded.Id);

            // Assert
            result.Should().NotBeNull();
            result!.Name.Should().Be("Specific Project");
            result.Id.Should().Be(seeded.Id);
        }

        [Fact]
        public async Task GetProjectDetailsAsync_NonExistentId_ShouldReturnNull()
        {
            // Act
            var result = await _service.GetProjectDetailsAsync(Guid.NewGuid());

            // Assert
            result.Should().BeNull();
        }

        [Fact]
        public async Task CreateProjectAsync_ShouldCreateItemAndReturnDto()
        {
            // Arrange
            var request = new CreateCatalogItemDto("New Res", "DevCo", "Miami", "Q4 2026", "Planning", "Desc", true, null, null, null, null, null);

            // Act
            var result = await _service.CreateProjectAsync(request);

            // Assert
            result.Should().NotBeNull();
            result.Name.Should().Be("New Res");

            var persisted = await _projectRepo.GetByIdAsync(result.Id);
            persisted.Should().NotBeNull();
            persisted!.Name.Should().Be("New Res");
        }

        [Fact]
        public async Task UpdateProjectAsync_ExistingItem_ShouldUpdateProperties()
        {
            // Arrange
            var seeded = await SeedProjectAsync("Old Name");
            var request = new UpdateCatalogItemDto(seeded.Id, "Updated Name", "New Dev", "New Loc", "2027", "Active", "Desc", false, null, null, null, null, null);

            // Act
            var result = await _service.UpdateProjectAsync(request);

            // Assert
            result.Should().NotBeNull();
            result!.Name.Should().Be("Updated Name");
            result.Developer.Should().Be("New Dev");

            var persisted = await _projectRepo.GetByIdAsync(seeded.Id);
            persisted!.IsActive.Should().BeFalse();
        }

        [Fact]
        public async Task UpdateProjectAsync_WithMaterialsAndVision_ShouldUpdateInPlace()
        {
            // Arrange
            var seeded = await SeedProjectAsync("Residence Initial");
            var initialMaterials = new CreateSpecificationsDto(
                new List<SpecificationDto>
                {
                    new SpecificationDto("Shield", "Isolation Phonite", "Double vitrage phonique 16mm"),
                    new SpecificationDto("Sparkles", "Sol Marbre", "Marbre Thassos premier choix")
                },
                new List<SpecificationDto>
                {
                    new SpecificationDto("Cpu", "Domotique", "Gestion intelligente")
                }
            );
            var initialVision = new CreateOverviewDto(
                "L'art de vivre",
                new List<string> { "Paragraphe 1", "Paragraphe 2" },
                "Citation architecturale",
                "Architecte en chef",
                new List<CreateOverviewImageDto>
                {
                    new CreateOverviewImageDto(null, "Façade", "Perspective Façade", "Architecture", "h-64")
                }
            );
            var initialStats = new List<StatDto>
            {
                new StatDto("Superficie", "3500 m²"),
                new StatDto("Lots", "24")
            };

            var firstUpdateRequest = new UpdateCatalogItemDto(
                seeded.Id, "Residence V1", "Platform", "City", "2027", "Commercialisation", "Desc V1", true, null, null,
                initialStats, initialVision, initialMaterials, true, new List<string> { "Standard 1" }
            );

            // Act 1: Initial population
            var v1 = await _service.UpdateProjectAsync(firstUpdateRequest);

            // Assert 1
            v1.Should().NotBeNull();
            v1!.Materials.MainSpecs.Should().HaveCount(2);
            v1.Materials.TechHighlights.Should().HaveCount(1);
            v1.Vision.Images.Should().HaveCount(1);
            v1.Stats.Should().HaveCount(2);

            // Act 2: Mutate existing items, remove one spec, append a new tech highlight
            var updatedMaterials = new CreateSpecificationsDto(
                new List<SpecificationDto>
                {
                    new SpecificationDto("Shield", "Isolation Phonite Renforcée", "Triple vitrage 24mm")
                },
                new List<SpecificationDto>
                {
                    new SpecificationDto("Cpu", "Domotique V2", "Gestion vocale et tactile"),
                    new SpecificationDto("Zap", "Borne de recharge", "Prise dédiée par box")
                }
            );

            var secondUpdateRequest = new UpdateCatalogItemDto(
                seeded.Id, "Residence V2", "Platform", "City", "2027", "Commercialisation", "Desc V2", true, null, null,
                initialStats, initialVision, updatedMaterials, true, new List<string> { "Standard 1" }
            );

            var v2 = await _service.UpdateProjectAsync(secondUpdateRequest);

            // Assert 2
            v2.Should().NotBeNull();
            v2!.Materials.MainSpecs.Should().HaveCount(1);
            v2.Materials.MainSpecs[0].Title.Should().Be("Isolation Phonite Renforcée");
            v2.Materials.TechHighlights.Should().HaveCount(2);
            v2.Materials.TechHighlights[1].Title.Should().Be("Borne de recharge");
        }

        [Fact]
        public async Task UpdateProjectAsync_NonExistentItem_ShouldThrowKeyNotFoundException()
        {
            // Arrange
            var request = new UpdateCatalogItemDto(Guid.NewGuid(), "Test", "Dev", "Loc", "2027", "Active", "Desc", false, null, null, null, null, null);

            // Act & Assert
            await Assert.ThrowsAsync<KeyNotFoundException>(() => _service.UpdateProjectAsync(request));
        }

        [Fact]
        public async Task DeleteProjectAsync_ExistingItem_ShouldReturnTrue()
        {
            // Arrange
            var seeded = await SeedProjectAsync("To Delete");

            // Act
            var result = await _service.DeleteProjectAsync(seeded.Id);

            // Assert
            result.Should().BeTrue();
            var deletedItem = await _projectRepo.GetByIdAsync(seeded.Id);
            deletedItem.Should().BeNull();
        }

        [Fact]
        public async Task AddUnitAsync_ShouldCreateUnitAndReturnDto()
        {
            // Arrange
            var project = await SeedProjectAsync();
            var request = new CreateVariantDto(project.Id, "2", "T3", "Apt 2B", "80", "15.5", 25000000m, 3, 2, "Available", new List<string>(), true, null, null);

            // Act
            var result = await _service.AddUnitAsync(request);

            // Assert
            result.Should().NotBeNull();
            result.Typology.Should().Be("T3");
            result.ProjectId.Should().Be(project.Id);

            var persisted = await _unitRepo.GetByIdAsync(result.Id);
            persisted.Should().NotBeNull();
            persisted!.Title.Should().Be("Apt 2B");
        }

        [Fact]
        public async Task GetFeaturedProjectsAsync_ShouldOnlyReturnFeaturedProjects()
        {
            // Arrange
            var regularProject = await SeedProjectAsync("Regular Project");
            var featuredProject = await SeedProjectAsync("Featured Project");
            featuredProject.IsFeatured = true;
            await _projectRepo.UpdateAsync(featuredProject);
            await _projectRepo.SaveChangesAsync();

            // Act
            var results = await _service.GetFeaturedProjectsAsync(limit: 2);

            // Assert - Only featured projects should be returned (no fallback to regular projects)
            results.Should().HaveCount(1);
            results[0].Name.Should().Be("Featured Project");
            results[0].IsFeatured.Should().BeTrue();
        }

        [Fact]
        public async Task GetFeaturedProjectsAsync_ShouldCapAt3ProjectsMax()
        {
            // Arrange - create 5 featured projects
            for (int i = 1; i <= 5; i++)
            {
                var p = await SeedProjectAsync($"Featured Project {i}");
                p.IsFeatured = true;
                await _projectRepo.UpdateAsync(p);
            }
            await _projectRepo.SaveChangesAsync();

            // Act - request with limit 10
            var results = await _service.GetFeaturedProjectsAsync(limit: 10);

            // Assert - should be clamped to 3 max
            results.Should().HaveCount(3);
            results.All(r => r.IsFeatured).Should().BeTrue();
        }

        [Fact]
        public async Task GetPublicPropertiesAsync_ShouldOnlyReturnFeaturedUnitsCappedAt4()
        {
            // Arrange - Seed project and units
            var project = await SeedProjectAsync("Active Project");
            
            // Seed 5 featured units and 2 non-featured units
            for (int i = 1; i <= 5; i++)
            {
                await _service.AddUnitAsync(new CreateVariantDto(
                    project.Id, "1", "F4", $"Featured Unit {i}", "120", "10", 30000000m, 3, 2, "Available", new List<string>(), true, null, null));
            }
            for (int i = 1; i <= 2; i++)
            {
                await _service.AddUnitAsync(new CreateVariantDto(
                    project.Id, "1", "F3", $"Regular Unit {i}", "90", "5", 20000000m, 2, 1, "Available", new List<string>(), false, null, null));
            }

            // Act - Request 10 properties
            var results = await _service.GetPublicPropertiesAsync(limit: 10);

            // Assert - Should only return 4 featured units max (strictly featured and capped at 4)
            results.Should().HaveCount(4);
            results.All(u => u.Title.StartsWith("Featured Unit")).Should().BeTrue();
        }

        [Fact]
        public async Task DeleteProjectAsync_ShouldSoftDeleteProjectAndAllAssociatedUnits()
        {
            // Arrange
            var project = await SeedProjectAsync("Project to Delete");
            var unit1 = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "1", "F4", "Unit 1", "120", "10", 30000000m, 3, 2, "Available", new List<string>(), true, null, null));
            var unit2 = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "2", "F3", "Unit 2", "90", "5", 20000000m, 2, 1, "Available", new List<string>(), false, null, null));

            // Act
            var deleteResult = await _service.DeleteProjectAsync(project.Id);

            // Assert
            deleteResult.Should().BeTrue();

            // Project should be marked as deleted in database
            var projectInDb = await _dbContext.CatalogItems.IgnoreQueryFilters().FirstOrDefaultAsync(p => p.Id == project.Id);
            projectInDb.Should().NotBeNull();
            projectInDb!.IsDeleted.Should().BeTrue();

            // Child units should also be marked as deleted
            var unitsInDb = await _dbContext.ItemVariants.IgnoreQueryFilters().Where(u => u.ProjectId == project.Id).ToListAsync();
            unitsInDb.Should().HaveCount(2);
            unitsInDb.All(u => u.IsDeleted).Should().BeTrue();

            // Standard query with global filter should no longer return them
            var publicProject = await _service.GetProjectDetailsAsync(project.Id);
            publicProject.Should().BeNull();
        }

        [Fact]
        public async Task DeleteUnitAsync_ShouldSoftDeleteSingleUnit()
        {
            // Arrange
            var project = await SeedProjectAsync("Project for Unit Delete");
            var unit = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "1", "F4", "Single Unit", "120", "10", 30000000m, 3, 2, "Available", new List<string>(), true, null, null));

            // Act
            var deleteResult = await _service.DeleteUnitAsync(unit.Id);

            // Assert
            deleteResult.Should().BeTrue();
            var unitInDb = await _dbContext.ItemVariants.IgnoreQueryFilters().FirstOrDefaultAsync(u => u.Id == unit.Id);
            unitInDb.Should().NotBeNull();
            unitInDb!.IsDeleted.Should().BeTrue();
        }

        [Fact]
        public async Task UpdateUnitAsync_ShouldUpdateAllFieldsSuccessfully()
        {
            // Arrange
            var project = await SeedProjectAsync("Project for Unit Update");
            var unit = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "1", "F4", "Original Title", "120", "10", 30000000m, 3, 2, "Available", new List<string> { "Chambre 1" }, true, null, null));

            // Act
            var updateDto = new UpdateVariantDto(
                unit.Id, "2", "F3", "Updated Title", "90", "5", 25000000m, 2, 1, "Reserved", new List<string> { "Chambre 1", "Chambre 2" }, false, null, null);
            var result = await _service.UpdateUnitAsync(updateDto);

            // Assert
            result.Should().NotBeNull();
            result!.Title.Should().Be("Updated Title");
            result.Level.Should().Be("2");
            result.Typology.Should().Be("F3");
            result.Status.Should().Be("Reserved");
            result.Price.Should().Be(25000000m);
            result.IsFeatured.Should().BeFalse();
            result.Rooms.Should().HaveCount(2);

            // Check DB persistence
            var inDb = await _dbContext.ItemVariants.FirstOrDefaultAsync(u => u.Id == unit.Id);
            inDb.Should().NotBeNull();
            inDb!.Title.Should().Be("Updated Title");
            inDb.Status.Should().Be("Reserved");
            inDb.Rooms.Should().HaveCount(2);
        }

        [Fact]
        public async Task UpdateUnitAsync_WithOptionalAndNullFields_ShouldFallbackSafelyAndNotFail()
        {
            // Arrange
            var project = await SeedProjectAsync("Project for Resilient Unit Update");
            var unit = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "RDC", "F4 Grand Standing", "Unit Resilience Test", "110", "Balcon", null, 3, 2, "Available", null, false, null, null));

            // Act: Update with null surfaceExt, null price, null bedrooms, null bathrooms
            var updateDto = new UpdateVariantDto(
                unit.Id, "1er Étage", "F4 Traversant", "Unit Resilience Modified", "115", null, null, null, null, null, null, true, null, null);
            var result = await _service.UpdateUnitAsync(updateDto);

            // Assert
            result.Should().NotBeNull();
            result!.Title.Should().Be("Unit Resilience Modified");
            result.Level.Should().Be("1er Étage");
            result.SurfaceExt.Should().Be(string.Empty);
            result.Bedrooms.Should().Be(3); // Preserved previous value
            result.Bathrooms.Should().Be(2); // Preserved previous value
            result.Status.Should().Be("Available");
            result.IsFeatured.Should().BeTrue();
        }

        [Fact]
        public async Task GetProjectDetailsAsync_ShouldNotIncludeSoftDeletedUnits()
        {
            // Arrange
            var project = await SeedProjectAsync("Project with Deleted Unit");
            var unit1 = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "1", "F3", "Unit Active", "80", "", null, 2, 1, "Available", null, false, null, null));
            var unit2 = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "2", "F4", "Unit To Delete", "100", "", null, 3, 2, "Available", null, false, null, null));

            // Delete unit 2
            await _service.DeleteUnitAsync(unit2.Id);

            // Act
            var details = await _service.GetProjectDetailsAsync(project.Id);

            // Assert
            details.Should().NotBeNull();
            details!.Units.Should().ContainSingle(u => u.Id == unit1.Id);
            details.Units.Should().NotContain(u => u.Id == unit2.Id);
        }

        [Fact]
        public async Task CreateProjectAsync_ShouldGenerateSlugAndResolveViaGetProjectBySlugAsync()
        {
            // Arrange
            var dto = new CreateCatalogItemDto(
                Name: "Édition Prestige Élégance 2026",
                Developer: "Acme Studio",
                Location: "Paris",
                DeliveryDate: "Q4 2026",
                Status: "Active",
                ShortDescription: "Modular showcase item",
                IsActive: true,
                HeroImageMediaAssetId: null,
                GalleryMediaAssetIds: new List<Guid>(),
                Stats: new List<StatDto>(),
                Vision: new CreateOverviewDto("Vision", new List<string>(), "Quote", "Author", new List<CreateOverviewImageDto>()),
                Materials: new CreateSpecificationsDto(new List<SpecificationDto>(), new List<SpecificationDto>()),
                IsFeatured: true
            );

            // Act
            var created = await _service.CreateProjectAsync(dto);
            var resolvedBySlug = await _service.GetProjectBySlugAsync(created.Slug);

            // Assert
            created.Slug.Should().Be("edition-prestige-elegance-2026");
            resolvedBySlug.Should().NotBeNull();
            resolvedBySlug!.Id.Should().Be(created.Id);
            resolvedBySlug.Name.Should().Be("Édition Prestige Élégance 2026");
        }

        [Fact]
        public async Task GetPublicCatalogAsync_ShouldRollUpVariantDiscount_AndExcludeUnavailableFromTotalUnits()
        {
            // Arrange
            var project = await SeedProjectAsync("Catalog Rollup Item", true);
            await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "1", "Pro", "Available Variant", "100", null, 18000m, 2, 1, "Available",
                HasDiscount: true, DiscountText: "-15% Launch", OriginalPrice: 21000m));
            await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "2", "Starter", "Unavailable Variant", "50", null, 9000m, 1, 1, "Unavailable"));
            await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "3", "Enterprise", "Sold Variant", "200", null, 35000m, 4, 3, "Sold"));

            // Act
            var paged = await _service.GetPublicCatalogAsync(1, 10, null);
            var item = paged.Items.Single(i => i.Id == project.Id);

            // Assert
            item.HasDiscount.Should().BeTrue();
            item.DiscountText.Should().Be("-15% Launch");
            item.TotalUnits.Should().Be(1);
        }

        [Fact]
        public async Task GetPublicPropertiesAsync_ShouldExcludeUnavailableAndSoldVariants_AndBuildSlugHref()
        {
            // Arrange
            var project = await SeedProjectAsync("Alpha Flagship", true);
            project.Slug = "alpha-flagship";
            await _projectRepo.SaveChangesAsync();

            var activeVariant = await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "Tier A", "Pro", "Pro Active", "80", null, 12000m, 2, 1, "Available",
                IsFeatured: true, HasDiscount: true, DiscountText: "-10%", OriginalPrice: 13500m));
            await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "Tier B", "Basic", "Sold Featured", "60", null, 8000m, 1, 1, "Sold",
                IsFeatured: true));
            await _service.AddUnitAsync(new CreateVariantDto(
                project.Id, "Tier C", "Basic", "Unavailable Featured", "70", null, 9000m, 1, 1, "Unavailable",
                IsFeatured: true));

            // Act
            var cards = await _service.GetPublicPropertiesAsync();

            // Assert
            cards.Should().ContainSingle(c => c.Id == activeVariant.Id);
            var card = cards.Single();
            card.Href.Should().Be("/catalog/alpha-flagship#variants-section");
            card.HasDiscount.Should().BeTrue();
            card.OriginalPrice.Should().Be(13500m);
        }

        [Fact]
        public async Task Localization_CreateUpdateAndQuery_ShouldResolveRequestedLanguageAndFallbackCleanly()
        {
            // Arrange
            var translations = new Dictionary<string, CatalogItemTranslationDto>
            {
                ["en"] = new CatalogItemTranslationDto(
                    Name: "Horizon Suite",
                    Location: "North District",
                    Status: "Available",
                    ShortDescription: "Modular workspace solution"),
                ["ar"] = new CatalogItemTranslationDto(
                    Name: "جناح الأفق",
                    Location: "الحي الشمالي",
                    Status: "متاح",
                    ShortDescription: "حل مكتبي مرن وحديث")
            };

            var created = await _service.CreateProjectAsync(new CreateCatalogItemDto(
                Name: "Suite Horizon",
                Developer: "Core Studio",
                Location: "Secteur Nord",
                DeliveryDate: "Q2 2027",
                Status: "Disponible",
                ShortDescription: "Solution modulaire",
                IsActive: true,
                HeroImageMediaAssetId: null,
                GalleryMediaAssetIds: null,
                Stats: new List<StatDto>(),
                Vision: null,
                Materials: null,
                IsFeatured: true,
                Translations: translations));

            await _service.AddUnitAsync(new CreateVariantDto(
                ProjectId: created.Id,
                Level: "Tier 1",
                Typology: "Standard",
                Title: "Module Base",
                DimensionSpec: "85",
                Price: 12500m,
                Status: "Available",
                Translations: new Dictionary<string, ItemVariantTranslationDto>
                {
                    ["en"] = new ItemVariantTranslationDto(Title: "Base Module", Typology: "Standard EN", Level: "Tier 1 EN"),
                    ["ar"] = new ItemVariantTranslationDto(Title: "الوحدة الأساسية", Typology: "قياسي", Level: "المستوى الأول")
                }));

            // Act
            var enDetails = await _service.GetProjectBySlugAsync(created.Slug, lang: "en");
            var arDetails = await _service.GetProjectDetailsAsync(created.Id, lang: "ar");
            var arSearch = await _service.GetPublicCatalogAsync(1, 10, new CatalogSearchFilter(SearchTerm: "الأفق"), lang: "ar");

            // Assert
            enDetails.Should().NotBeNull();
            enDetails!.Name.Should().Be("Horizon Suite");
            enDetails.Location.Should().Be("North District");
            enDetails.Units.Should().ContainSingle();
            enDetails.Units.First().Title.Should().Be("Base Module");

            arDetails.Should().NotBeNull();
            arDetails!.Name.Should().Be("جناح الأفق");
            arDetails.Units.First().Title.Should().Be("الوحدة الأساسية");
            arDetails.Units.First().Typology.Should().Be("قياسي");

            arSearch.Items.Should().ContainSingle(i => i.Id == created.Id);
            arSearch.Items.First().Name.Should().Be("جناح الأفق");
        }
    }
}
