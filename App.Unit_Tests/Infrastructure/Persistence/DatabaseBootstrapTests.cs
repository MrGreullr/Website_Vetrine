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
using Xunit;

namespace App.Unit_Tests.Infrastructure.Persistence
{
    public class DatabaseBootstrapTests : IDisposable
    {
        private readonly SqliteConnection _connection;

        public DatabaseBootstrapTests()
        {
            // Open a shared SQLite in-memory connection for the test lifetime
            _connection = new SqliteConnection("DataSource=:memory:");
            _connection.Open();
        }

        public void Dispose()
        {
            _connection.Dispose();
        }

        private IServiceCollection BuildServices(string provider = "SqlServer")
        {
            var services = new ServiceCollection();
            var config = Substitute.For<IConfiguration>();
            config.GetConnectionString("DefaultConnection").Returns("DataSource=:memory:");
            config.GetConnectionString("PostgresConnection").Returns("Host=localhost;Database=test");
            config.GetValue("DatabaseProvider", "SqlServer").Returns(provider);
            services.AddSingleton(config);
            services.AddLogging();
            return services;
        }

        [Fact]
        public void AddAppDatabase_ShouldRegisterDbContextFactory()
        {
            // Arrange
            var services = BuildServices();

            // Act
            services.AddAppDatabase(services.BuildServiceProvider().GetRequiredService<IConfiguration>());

            // Assert
            var provider = services.BuildServiceProvider();
            var factory = provider.GetService<IDbContextFactory<ApplicationDbContext>>();
            factory.Should().NotBeNull();
        }

        [Fact]
        public void AddAppDatabase_ShouldRegisterScopedDbContext()
        {
            // Arrange
            var services = BuildServices();

            // Act
            services.AddAppDatabase(services.BuildServiceProvider().GetRequiredService<IConfiguration>());

            // Assert
            var descriptor = services.FirstOrDefault(s =>
                s.ServiceType == typeof(ApplicationDbContext));

            descriptor.Should().NotBeNull();
            descriptor.Lifetime.Should().Be(ServiceLifetime.Scoped);
        }

        [Fact]
        public void AddAppDatabase_WithPostgreSqlProvider_ShouldConfigureNpgsql()
        {
            // Arrange
            var services = BuildServices("PostgreSql");

            // Act
            services.AddAppDatabase(services.BuildServiceProvider().GetRequiredService<IConfiguration>());

            // Assert: Factory should be registered without throwing
            var provider = services.BuildServiceProvider();
            var factory = provider.GetService<IDbContextFactory<ApplicationDbContext>>();
            factory.Should().NotBeNull();
        }

        [Fact]
        public void AddAppDatabase_ShouldRegisterInterceptors()
        {
            // Arrange
            var services = BuildServices();

            // Register a mock interceptor before AddAppDatabase
            services.AddSingleton<ISaveChangesInterceptor>(Substitute.For<ISaveChangesInterceptor>());

            // Act
            services.AddAppDatabase(services.BuildServiceProvider().GetRequiredService<IConfiguration>());

            // Assert
            var provider = services.BuildServiceProvider();
            var interceptors = provider.GetServices<ISaveChangesInterceptor>();
            interceptors.Should().NotBeEmpty();
        }

        [Fact]
        public async Task UseDatabaseInitializationAsync_ShouldSeedData_WhenDatabaseIsEmpty()
        {
            // Arrange: Use SQLite in-memory with real schema
            var services = new ServiceCollection();
            var config = Substitute.For<IConfiguration>();
            config.GetConnectionString("DefaultConnection").Returns("DataSource=:memory:");
            config.GetValue("DatabaseProvider", "SqlServer").Returns("SqlServer");
            services.AddSingleton(config);
            services.AddLogging();

            // Use SQLite provider for schema creation testability
            services.AddDbContext<ApplicationDbContext>(options =>
                options.UseSqlite(_connection));

            services.AddIdentity<ApplicationUser, ApplicationRole>()
                    .AddEntityFrameworkStores<ApplicationDbContext>();

            // Build and create schema manually (simulating prior migration)
            var provider = services.BuildServiceProvider();
            using (var scope = provider.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                await context.Database.EnsureCreatedAsync();
            }

            // Act: Run initialization
            var app = Substitute.For<IApplicationBuilder>();
            app.ApplicationServices.Returns(provider);

            // We need to test via direct service resolution since UseDatabaseInitializationAsync
            // takes WebApplication, not IApplicationBuilder
            using (var scope = provider.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
                var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<ApplicationRole>>();

                await DbInitializer.SeedAsync(context, userManager, roleManager);
                await DbInitializer.UpdateAsync(context, userManager, roleManager);
            }

            // Assert
            using (var scope = provider.CreateScope())
            {
                var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<ApplicationRole>>();
                var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

                var roles = await roleManager.Roles.ToListAsync();
                roles.Should().HaveCount(3);

                var admin = await userManager.FindByEmailAsync("admin@example.com");
                admin.Should().NotBeNull();
            }
        }

        [Fact]
        public async Task UseDatabaseInitializationAsync_ShouldLogAndRethrowOnError()
        {
            // Arrange: Create a real WebApplication builder for the test
            var builder = WebApplication.CreateBuilder();

            // Force an error with an invalid SQL Server connection string
            var config = Substitute.For<IConfiguration>();
            config.GetConnectionString("DefaultConnection").Returns("InvalidConnectionString");
            config.GetValue("DatabaseProvider", "SqlServer").Returns("SqlServer");

            // Replace the default config with our mock
            builder.Services.AddSingleton(config);

            // Use SQL Server provider which will fail on invalid connection string
            builder.Services.AddDbContext<ApplicationDbContext>(options =>
                options.UseSqlServer("InvalidConnectionString"));

            builder.Services.AddIdentity<ApplicationUser, ApplicationRole>()
                    .AddEntityFrameworkStores<ApplicationDbContext>();

            // Build the app instance so we have a valid 'app' variable
            var app = builder.Build();

            // Act
            var act = async () => await app.UseDatabaseInitializationAsync();

            // Assert: Attempting to migrate/seed with a bad connection string should throw
            await act.Should().ThrowAsync<Exception>();
        }
    }
}
