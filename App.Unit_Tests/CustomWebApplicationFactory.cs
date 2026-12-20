using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;

namespace App.Unit_Tests
{
    /// <summary>
    /// Shared factory for all integration tests.
    /// Guarantees:
    /// 1. Testing environment → skips runtime MigrateAsync/SeedAsync
    /// 2. Unique DB per fixture instance → no cross-class collisions
    /// 3. In-memory database → zero dependency on local SQL Server / LocalDB instances
    /// 4. Provides required configuration to bypass Program.cs validation guards
    /// </summary>
    public class CustomWebApplicationFactory<TProgram> : WebApplicationFactory<TProgram>
    where TProgram : class
    {
        private readonly string _dbName;

        public CustomWebApplicationFactory()
        {
            _dbName = $"DSE_Test_{Guid.NewGuid():N}";
        }

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            // Force Testing environment so Program.cs skips database initialization
            builder.UseEnvironment("Testing");

            const string jwtSecret = "12345678901234567890123456789012";
            const string encryptionKey = "12345678901234567890123456789012";

            builder.UseSetting("DatabaseProvider", "InMemory");
            builder.UseSetting("ConnectionStrings:DefaultConnection", _dbName);
            builder.UseSetting("Jwt:Secret", jwtSecret);
            builder.UseSetting("SecuritySettings:EncryptionKey", encryptionKey);

            builder.ConfigureAppConfiguration((_, config) =>
            {
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["DatabaseProvider"] = "InMemory",
                    ["ConnectionStrings:DefaultConnection"] = _dbName,
                    ["Jwt:Secret"] = jwtSecret,
                    ["SecuritySettings:EncryptionKey"] = encryptionKey
                });
            });
        }

        protected override IHost CreateHost(IHostBuilder builder)
        {
            var host = base.CreateHost(builder);

            // Initialize schema once per fixture using EnsureCreated
            using var scope = host.Services.CreateScope();
            var context = scope.ServiceProvider
                .GetRequiredService<App.Infrastructure.Persistence.ApplicationDbContext>();

            context.Database.EnsureCreated();

            return host;
        }
    }
}
