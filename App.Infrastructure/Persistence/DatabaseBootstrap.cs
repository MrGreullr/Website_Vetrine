using App.Infrastructure.Identity;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace App.Infrastructure.Persistence
{
    public static class DatabaseBootstrap
    {
        public const string PostgreSqlMigrationsAssembly = "App.Migrations.PostgreSql";

        public static IServiceCollection AddAppDatabase(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddDbContextFactory<ApplicationDbContext>((serviceProvider, options) =>
            {
                var activeConfig = serviceProvider.GetService<IConfiguration>() ?? configuration;
                var provider = activeConfig.GetValue("DatabaseProvider", "SqlServer") ?? "SqlServer";
                var connectionString = activeConfig.GetConnectionString("DefaultConnection");

                var interceptors = serviceProvider.GetServices<ISaveChangesInterceptor>();
                options.AddInterceptors(interceptors);

                // SAFETY: Log pending model changes instead of throwing.
                // This prevents fatal startup loops if a dev forgets to add a migration,
                // while still surfacing the issue in logs.
                options.ConfigureWarnings(warnings =>
                    warnings.Log(RelationalEventId.PendingModelChangesWarning));

                if (provider.Equals("InMemory", StringComparison.OrdinalIgnoreCase))
                {
                    options.UseInMemoryDatabase(connectionString ?? "TestDb");
                }
                else if (provider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
                {
                    var pgConn = activeConfig.GetConnectionString("PostgresConnection")
                              ?? activeConfig.GetConnectionString("DefaultConnection");
                    options.UseNpgsql(pgConn, npgsqlOptions =>
                    {
                        npgsqlOptions.MigrationsAssembly(PostgreSqlMigrationsAssembly);
                        npgsqlOptions.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null);
                    });
                }
                else if (provider.Equals("MySql", StringComparison.OrdinalIgnoreCase))
                {
                    // options.UseMySql(...);
                }
                else
                {
                    options.UseSqlServer(connectionString, sqlOptions =>
                    {
                        sqlOptions.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null);
                    });
                }
            }, ServiceLifetime.Scoped);

            services.AddScoped(p =>
                p.GetRequiredService<IDbContextFactory<ApplicationDbContext>>().CreateDbContext());

            return services;
        }

        public static async Task UseDatabaseInitializationAsync(this WebApplication app)
        {
            if (app.Environment.IsEnvironment("Testing")) return;
            using var scope = app.Services.CreateScope();
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<ApplicationDbContext>>();

            try
            {
                var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

                // Resilient connection probe: allow cold database engine (e.g. LocalDB) to warm up
                var maxRetries = 3;
                for (var attempt = 1; attempt <= maxRetries; attempt++)
                {
                    try
                    {
                        if (await context.Database.CanConnectAsync())
                            break;

                        if (attempt < maxRetries)
                            await Task.Delay(1000);
                    }
                    catch (Exception ex) when (attempt < maxRetries)
                    {
                        logger.LogWarning(ex, "Database server connection attempt {Attempt}/{MaxRetries} failed. Retrying in 2 seconds...", attempt, maxRetries);
                        await Task.Delay(2000);
                    }
                }

                // Auto-migrate: applies pending migrations at runtime for relational databases
                if (context.Database.IsRelational())
                {
                    var pending = await context.Database.GetPendingMigrationsAsync();
                    if (pending.Any())
                    {
                        logger.LogInformation("Applying {Count} pending migrations...", pending.Count());
                        await context.Database.MigrateAsync();
                        logger.LogInformation("Migrations applied successfully.");
                    }

                    // Auto-align legacy database table names if upgrading from previous domain model
                    if (context.Database.IsSqlServer())
                    {
                        try
                        {
                            await context.Database.ExecuteSqlRawAsync(@"
                                IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'RealEstateProjects') 
                                   AND NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'CatalogItems')
                                BEGIN
                                    EXEC sp_rename 'RealEstateProjects', 'CatalogItems';
                                END;
                                IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ProjectUnits') 
                                   AND NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ItemVariants')
                                BEGIN
                                    EXEC sp_rename 'ProjectUnits', 'ItemVariants';
                                END;
                            ");
                        }
                        catch (Exception ex)
                        {
                            logger.LogWarning(ex, "Could not execute automatic table rename for CatalogItems / ItemVariants.");
                        }
                    }
                    else if (context.Database.IsNpgsql())
                    {
                        try
                        {
                            await context.Database.ExecuteSqlRawAsync(@"
                                DO $$
                                BEGIN
                                    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'RealEstateProjects') 
                                       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'CatalogItems') THEN
                                        ALTER TABLE ""RealEstateProjects"" RENAME TO ""CatalogItems"";
                                    END IF;
                                    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ProjectUnits') 
                                       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ItemVariants') THEN
                                        ALTER TABLE ""ProjectUnits"" RENAME TO ""ItemVariants"";
                                    END IF;
                                END $$;
                            ");
                        }
                        catch (Exception ex)
                        {
                            logger.LogWarning(ex, "Could not execute automatic PostgreSQL table rename for CatalogItems / ItemVariants.");
                        }
                    }
                }
                else
                {
                    await context.Database.EnsureCreatedAsync();
                }

                var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
                var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<ApplicationRole>>();
                var config = scope.ServiceProvider.GetService<IConfiguration>();

                await DbInitializer.SeedAsync(context, userManager, roleManager, config, logger);
                logger.LogInformation("Database seeded successfully.");

                await DbInitializer.UpdateAsync(context, userManager, roleManager, config, logger);
                logger.LogInformation("Database updated successfully.");

                var normalizer = scope.ServiceProvider.GetService<App.Infrastructure.Services.Catalog.CatalogDataNormalizationService>();
                if (normalizer != null)
                {
                    await normalizer.RunAsync();
                }

                logger.LogInformation("Database initialization completed.");
            }
            catch (Exception ex)
            {
                logger.LogCritical(ex, "Fatal error during database initialization.");
                throw;
            }
        }
    }
}