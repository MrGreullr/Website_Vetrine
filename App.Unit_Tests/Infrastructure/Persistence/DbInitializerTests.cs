using App.Application.Security;
using App.Infrastructure.Identity;
using App.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using System.Security.Claims;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Persistence
{
    public class DbInitializerTests
    {
        // ============================================================================
        // Helper: Build a fresh DI container with InMemory database and Identity
        // ============================================================================
        private static ServiceProvider BuildTestProvider(string dbName = null)
        {
            dbName ??= $"TestDb_{Guid.NewGuid()}";

            var services = new ServiceCollection();

            var configMock = Substitute.For<IConfiguration>();
            configMock["SecuritySettings:EncryptionKey"].Returns("12345678901234567890123456789012");
            services.AddSingleton(configMock);
            services.AddLogging();

            services.AddDbContext<ApplicationDbContext>(options =>
                options.UseInMemoryDatabase(databaseName: dbName));

            services.AddIdentity<ApplicationUser, ApplicationRole>()
                    .AddEntityFrameworkStores<ApplicationDbContext>();

            return services.BuildServiceProvider();
        }

        // ============================================================================
        // SeedAsync Tests
        // ============================================================================

        [Fact]
        public async Task SeedAsync_WhenDatabaseIsEmpty_ShouldSeedRolesAndAdmin()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager);

            // Assert: Verify roles were persisted
            var roles = await roleManager.Roles.ToListAsync();
            roles.Should().HaveCount(3);
            roles.Select(r => r.Name).Should().Contain(new[] { "Admin", "Moderator", "User" });

            // Assert: Verify Admin role has all permissions
            var adminRole = await roleManager.FindByNameAsync("Admin");
            var adminClaims = await roleManager.GetClaimsAsync(adminRole);
            adminClaims.Should().Contain(c => c.Type == "Permission");

            // Assert: Verify the admin user was persisted
            var users = await userManager.Users.ToListAsync();
            users.Should().HaveCount(1);

            var admin = users.First();
            admin.Email.Should().Be("admin@example.com");
            admin.UserName.Should().Be("admin@example.com");
            admin.IsActive.Should().BeTrue();
            admin.EmailConfirmed.Should().BeTrue();

            // Assert: Verify admin is in Admin role
            var isInRole = await userManager.IsInRoleAsync(admin, "Admin");
            isInRole.Should().BeTrue();
        }

        [Fact]
        public async Task SeedAsync_WhenDatabaseAlreadyHasCustomRoles_ShouldStillSeedAdmin()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            // Pre-seed a custom role
            await roleManager.CreateAsync(new ApplicationRole
            {
                Name = "ExistingRole",
                NormalizedName = "EXISTINGROLE"
            });

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager);

            // Assert: The existing role should still be there, PLUS the 3 system roles
            var roles = await roleManager.Roles.ToListAsync();
            roles.Should().HaveCount(4);
            roles.Should().Contain(r => r.Name == "ExistingRole");

            // Assert: The admin user SHOULD be created by the new resilient logic
            var users = await userManager.Users.ToListAsync();
            users.Should().HaveCount(1);
            users.First().Email.Should().Be("admin@example.com");
        }

        [Fact]
        public async Task SeedAsync_WhenAdminRoleAlreadyExists_ShouldNotDuplicatePermissions()
        {
            // Arrange: Seed once
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            await DbInitializer.SeedAsync(context, userManager, roleManager);
            var adminRole = await roleManager.FindByNameAsync("Admin");
            var initialClaims = await roleManager.GetClaimsAsync(adminRole);
            var initialCount = initialClaims.Count;

            // Act: Run SeedAsync again (simulating app restart)
            await DbInitializer.SeedAsync(context, userManager, roleManager);

            // Assert: Permissions should not be duplicated
            var finalClaims = await roleManager.GetClaimsAsync(adminRole);
            finalClaims.Should().HaveCount(initialCount);
        }

        // ============================================================================
        // UpdateAsync Tests
        // ============================================================================

        [Fact]
        public async Task UpdateAsync_ShouldAddMissingPermissionsToAdminRole()
        {
            // Arrange: Seed with Admin role but strip some permissions
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            await DbInitializer.SeedAsync(context, userManager, roleManager);

            var adminRole = await roleManager.FindByNameAsync("Admin");
            var allPermissions = Permissions.GetAllFlatPermissions().ToList();

            // Remove half the permissions to simulate "new permissions added in code"
            var existingClaims = await roleManager.GetClaimsAsync(adminRole);
            var claimsToRemove = existingClaims
                .Where(c => c.Type == "Permission")
                .Take(allPermissions.Count / 2)
                .ToList();

            foreach (var claim in claimsToRemove)
            {
                await roleManager.RemoveClaimAsync(adminRole, claim);
            }

            var afterRemoval = await roleManager.GetClaimsAsync(adminRole);
            afterRemoval.Count(c => c.Type == "Permission").Should().BeLessThan(allPermissions.Count);

            // Act: Run UpdateAsync to sync permissions
            await DbInitializer.UpdateAsync(context, userManager, roleManager);

            // Assert: All permissions should be restored
            var finalClaims = await roleManager.GetClaimsAsync(adminRole);
            var finalPermissions = finalClaims
                .Where(c => c.Type == "Permission")
                .Select(c => c.Value)
                .ToHashSet();

            finalPermissions.Should().BeEquivalentTo(allPermissions);
        }

        [Fact]
        public async Task UpdateAsync_ShouldRemoveStalePermissionsFromAdminRole()
        {
            // Arrange: Seed normally, then add a "stale" permission
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            await DbInitializer.SeedAsync(context, userManager, roleManager);

            var adminRole = await roleManager.FindByNameAsync("Admin");
            var allPermissions = Permissions.GetAllFlatPermissions().ToHashSet();

            // Add a stale permission that doesn't exist in code
            await roleManager.AddClaimAsync(adminRole, new Claim("Permission", "StalePermission"));

            var beforeSync = await roleManager.GetClaimsAsync(adminRole);
            beforeSync.Should().Contain(c => c.Value == "StalePermission");

            // Act
            await DbInitializer.UpdateAsync(context, userManager, roleManager);

            // Assert: Stale permission removed, valid ones remain
            var afterSync = await roleManager.GetClaimsAsync(adminRole);
            afterSync.Should().NotContain(c => c.Value == "StalePermission");
            afterSync.Count(c => c.Type == "Permission").Should().Be(allPermissions.Count);
        }

        [Fact]
        public async Task UpdateAsync_WhenAdminUserLacksAdminRole_ShouldReassignRole()
        {
            // Arrange: Seed, then remove Admin role from admin user
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            await DbInitializer.SeedAsync(context, userManager, roleManager);

            var adminUser = await userManager.FindByEmailAsync("admin@example.com");
            await userManager.RemoveFromRoleAsync(adminUser, "Admin");

            var beforeUpdate = await userManager.IsInRoleAsync(adminUser, "Admin");
            beforeUpdate.Should().BeFalse();

            // Act
            await DbInitializer.UpdateAsync(context, userManager, roleManager);

            // Assert
            var afterUpdate = await userManager.IsInRoleAsync(adminUser, "Admin");
            afterUpdate.Should().BeTrue();
        }

        [Fact]
        public async Task UpdateAsync_WhenAdminRoleDoesNotExist_ShouldDoNothing()
        {
            // Arrange: Empty database (no Admin role seeded)
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            // Act: Should not throw
            var act = async () => await DbInitializer.UpdateAsync(context, userManager, roleManager);

            // Assert
            await act.Should().NotThrowAsync();
        }

        [Fact]
        public async Task SeedAsync_InProduction_WithoutAdminPassword_ShouldNotSeedAdminUser()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            var configMock = Substitute.For<IConfiguration>();
            configMock["ASPNETCORE_ENVIRONMENT"].Returns("Production");
            configMock["Seed:AdminPassword"].Returns((string)null);

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager, configMock);

            // Assert: Roles should be seeded, but admin user should NOT be created with default password
            var roles = await roleManager.Roles.ToListAsync();
            roles.Should().HaveCount(3);

            var users = await userManager.Users.ToListAsync();
            users.Should().BeEmpty();
        }

        [Fact]
        public async Task SeedAsync_WhenAdminSeedDisabled_ShouldNotSeedAdminUser()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            var configMock = Substitute.For<IConfiguration>();
            configMock.GetSection("Seed:EnableAdminSeed").Value.Returns("false");
            var sectionMock = Substitute.For<IConfigurationSection>();
            sectionMock.Value.Returns("false");
            configMock.GetSection("Seed:EnableAdminSeed").Returns(sectionMock);

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager, configMock);

            // Assert
            var users = await userManager.Users.ToListAsync();
            users.Should().BeEmpty();
        }

        [Fact]
        public async Task SeedAsync_WithConfiguredAdminEmailAndPassword_ShouldSeedCorrectUser()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            var configMock = Substitute.For<IConfiguration>();
            configMock["Seed:AdminEmail"].Returns("custom.admin@example.com");
            configMock["Seed:AdminPassword"].Returns("SuperSecureP@ssw0rd123!");

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager, configMock);

            // Assert
            var user = await userManager.FindByEmailAsync("custom.admin@example.com");
            user.Should().NotBeNull();
            user.Email.Should().Be("custom.admin@example.com");
            var isInRole = await userManager.IsInRoleAsync(user, "Admin");
            isInRole.Should().BeTrue();
        }
        [Fact]
        public async Task SeedAsync_WhenSampleDataDisabled_ShouldNotSeedProjects()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            var configMock = Substitute.For<IConfiguration>();
            configMock["ASPNETCORE_ENVIRONMENT"].Returns("Production");
            var sectionMock = Substitute.For<IConfigurationSection>();
            sectionMock.Value.Returns("false");
            configMock.GetSection("Seed:EnableSampleData").Returns(sectionMock);

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager, configMock);

            // Assert: System settings are safely initialized, but NO sample projects are created
            var hasSettings = await context.SystemSettings.AnyAsync();
            hasSettings.Should().BeTrue();

            var projectCount = await context.CatalogItems.CountAsync();
            projectCount.Should().Be(0);
        }

        [Fact]
        public async Task SeedAsync_WhenProjectsAlreadyExist_ShouldNeverMutateOrOverwriteProjects()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            // Pre-seed an existing user project
            var customProject = new App.Domain.Entities.Catalog.CatalogItem
            {
                Name = "Sample Seed Item",
                Developer = "Enterprise Platform",
                Location = "Demo Location",
                Status = "Livré",
                IsFeatured = false,
                IsActive = true
            };
            context.CatalogItems.Add(customProject);
            await context.SaveChangesAsync();

            var configMock = Substitute.For<IConfiguration>();
            var sectionMock = Substitute.For<IConfigurationSection>();
            sectionMock.Value.Returns("true");
            configMock.GetSection("Seed:EnableSampleData").Returns(sectionMock);

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager, configMock);

            // Assert: The existing project must remain intact with IsFeatured unchanged
            var project = await context.CatalogItems.FirstOrDefaultAsync(p => p.Name == "Sample Seed Item");
            project.Should().NotBeNull();
            project.IsFeatured.Should().BeFalse();

            // Total projects count should remain 1 (no dummy project inserted)
            var totalProjects = await context.CatalogItems.CountAsync();
            totalProjects.Should().Be(1);
        }

        [Fact]
        public async Task SeedAsync_WhenEmpty_ShouldSeedEnglishDefaultAndCompleteLocalizedTriplets()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager);

            // Assert: Default regional language is English with all 3 languages enabled
            var settings = await context.SystemSettings.ToDictionaryAsync(s => s.Key, s => s.Value);
            settings["Regional.Language"].Should().Be("en");
            settings["Regional.EnabledLanguages"].Should().Be("en,fr,ar");

            // Assert: Localized triplet keys exist and differ across EN / FR / AR
            settings.Should().ContainKeys("Home.HeroHeadline::en", "Home.HeroHeadline::fr", "Home.HeroHeadline::ar");
            settings["Home.HeroHeadline::en"].Should().NotBeNullOrWhiteSpace();
            settings["Home.HeroHeadline::fr"].Should().NotBeNullOrWhiteSpace();
            settings["Home.HeroHeadline::ar"].Should().NotBeNullOrWhiteSpace();
            settings["Home.HeroHeadline::en"].Should().NotBe(settings["Home.HeroHeadline::fr"]);
            settings["Home.HeroHeadline::en"].Should().NotBe(settings["Home.HeroHeadline::ar"]);

            // Assert: JSON translations exist on PillarsJson & CatalogItem.TranslationsJson
            settings["About.PillarsJson"].Should().Contain("\"en\":").And.Contain("\"fr\":").And.Contain("\"ar\":");

            var seededItem = await context.CatalogItems.FirstOrDefaultAsync();
            seededItem.Should().NotBeNull();
            seededItem!.TranslationsJson.Should().NotBeNullOrWhiteSpace();
            seededItem.TranslationsJson.Should().Contain("\"en\":").And.Contain("\"fr\":").And.Contain("\"ar\":");
        }

        [Fact]
        public async Task SeedAsync_WhenLegacyFrenchDefaultWithoutLocalizedKeys_ShouldUpgradeToEnglishAndBackfill()
        {
            // Arrange
            var provider = BuildTestProvider();
            using var context = provider.GetRequiredService<ApplicationDbContext>();
            var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();

            context.SystemSettings.AddRange(
                new App.Domain.Entities.SystemSetting { Key = "Regional.Language", Value = "fr", Description = "Legacy Regional Language" },
                new App.Domain.Entities.SystemSetting { Key = "Regional.EnabledLanguages", Value = "fr,en,ar", Description = "Legacy Enabled Languages" },
                new App.Domain.Entities.SystemSetting { Key = "Home.HeroHeadline", Value = "Legacy Default Headline", Description = "Legacy Hero Headline" }
            );
            await context.SaveChangesAsync();

            // Act
            await DbInitializer.SeedAsync(context, userManager, roleManager);

            // Assert
            var settings = await context.SystemSettings.ToDictionaryAsync(s => s.Key, s => s.Value);
            settings["Regional.Language"].Should().Be("en");
            settings.Should().ContainKeys("Home.HeroHeadline::en", "Home.HeroHeadline::fr", "Home.HeroHeadline::ar");
        }
    }
}
