using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace App.Infrastructure.Persistence
{
    public class DbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            var serverDirectory = FindStartupDirectory(Directory.GetCurrentDirectory(), "App.Server");

            var configuration = new ConfigurationBuilder()
                .SetBasePath(serverDirectory)
                .AddJsonFile("appsettings.json", optional: false)
                .AddJsonFile("appsettings.Development.json", optional: true)
                // Select the provider for EF tooling without changing committed appsettings.
                .AddEnvironmentVariables()
                .Build();

            var builder = new DbContextOptionsBuilder<ApplicationDbContext>();
            var connectionString = configuration.GetConnectionString("DefaultConnection");
            var dbProvider = configuration.GetValue<string>("DatabaseProvider", "SqlServer") ?? "SqlServer";

            if (dbProvider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
            {
                var pgConnection = configuration.GetConnectionString("PostgresConnection") ?? connectionString;
                builder.UseNpgsql(pgConnection,
                    postgres => postgres.MigrationsAssembly(DatabaseBootstrap.PostgreSqlMigrationsAssembly));
            }
            else
            {
                builder.UseSqlServer(connectionString);
            }

            return new ApplicationDbContext(builder.Options, configuration);
        }

        private static string FindStartupDirectory(string startDir, string startupProjectName)
        {
            var dir = new DirectoryInfo(startDir);
            while (dir is not null)
            {
                var candidate = Path.Combine(dir.FullName, startupProjectName);
                if (Directory.Exists(candidate))
                {
                    return candidate;
                }

                var srcCandidate = Path.Combine(dir.FullName, "src", startupProjectName);
                if (Directory.Exists(srcCandidate))
                {
                    return srcCandidate;
                }

                dir = dir.Parent;
            }

            throw new DirectoryNotFoundException(
                $"Could not locate '{startupProjectName}' starting from '{startDir}'.");
        }
    }
}