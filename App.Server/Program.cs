using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.ResponseCompression;
using Serilog;
using System.Security.Claims;
using System.Threading.RateLimiting;
using App.Infrastructure;
using App.Infrastructure.Persistence;
using App.Infrastructure.Services.Workers;
using App.Server.Bootstraps;
using App.Server.Middlewares;
using static App.Application.Security.Permissions;

namespace App.Server
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Load .env file if present in project or workspace root for beta deployment / dev (skipped in Testing)
            if (!builder.Environment.IsEnvironment("Testing"))
            {
                var envDict = LoadDotEnv(builder.Environment.ContentRootPath, builder.Environment.EnvironmentName);
                if (envDict.Count > 0)
                {
                    builder.Configuration.AddInMemoryCollection(envDict);
                }
            }

            // Load user secrets (development) and environment variables (all environments)
            builder.Configuration
                .AddUserSecrets<Program>(optional: true)
                .AddEnvironmentVariables();

            // --- Startup validation for required secrets ---
            ValidateRequiredConfiguration(builder.Configuration);

            builder.ConfigureLogging();
            try
            {
                builder.Services.AddInfrastructure(builder.Configuration);
                builder.Services.AddEndpointsApiExplorer();

                // FIX: Configure JSON serialization to use String Enums globally
                builder.Services.ConfigureHttpJsonOptions(options =>
                {
                    options.SerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
                });

                builder.Services.Configure<Microsoft.AspNetCore.Mvc.JsonOptions>(options =>
                {
                    options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
                });

                // Configure Forwarded Headers to safely parse proxies
                builder.Services.Configure<ForwardedHeadersOptions>(options =>
                {
                    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
                    // Clear networks/proxies in development or populate with trusted proxy IPs in production
                    options.KnownIPNetworks.Clear();
                    options.KnownProxies.Clear();
                });

                // Health checks
                builder.Services.AddHealthChecks();

                // SignalR for real-time notifications
                builder.Services.AddSignalR();

                // HSTS (HTTP Strict Transport Security)
                builder.Services.AddHsts(options =>
                {
                    options.MaxAge = TimeSpan.FromDays(365);
                    options.IncludeSubDomains = true;
                    options.Preload = true;
                });

                // Global exception handler + RFC 7807 ProblemDetails
                builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
                builder.Services.AddProblemDetails();

                // Request timeout (30s default for all endpoints)
                builder.Services.AddRequestTimeouts(options =>
                {
                    options.DefaultPolicy = new RequestTimeoutPolicy
                    {
                        Timeout = TimeSpan.FromSeconds(30)
                    };
                });

                // Consolidated Rate Limiting Configuration
                builder.Services.AddRateLimiter(options =>
                {
                    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

                    // "fixed" policy expected by controllers
                    options.AddPolicy("fixed", httpContext =>
                    RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "anonymous",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    }));

                    // "auth" policy for login/register
                    options.AddPolicy("auth", httpContext =>
                        RateLimitPartition.GetFixedWindowLimiter(
                            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "anonymous",
                            factory: _ => new FixedWindowRateLimiterOptions
                            {
                                PermitLimit = 5,
                                Window = TimeSpan.FromMinutes(1),
                                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                                QueueLimit = 0
                            }));

                    // "writeOnly" policy for state-changing endpoints
                    options.AddPolicy("writeOnly", httpContext =>
                        RateLimitPartition.GetFixedWindowLimiter(
                            partitionKey: httpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                                          ?? httpContext.Connection.RemoteIpAddress?.ToString()
                                          ?? "anonymous",
                            factory: _ => new FixedWindowRateLimiterOptions
                            {
                                PermitLimit = 30,
                                Window = TimeSpan.FromMinutes(1),
                                QueueLimit = 0
                            }));

                    // "readOnly" policy for query and polling endpoints (e.g., notifications inbox)
                    options.AddPolicy("readOnly", httpContext =>
                        RateLimitPartition.GetFixedWindowLimiter(
                            partitionKey: httpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                                          ?? httpContext.Connection.RemoteIpAddress?.ToString()
                                          ?? "anonymous",
                            factory: _ => new FixedWindowRateLimiterOptions
                            {
                                PermitLimit = 60,
                                Window = TimeSpan.FromMinutes(1),
                                QueueLimit = 0
                            }));
                });

                // CORS — read allowed origins from configuration
                var corsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                    ?? new[] { "https://localhost:58228" };

                builder.Services.AddCors(options =>
                {
                    options.AddPolicy("AllowFrontend", policy =>
                    {
                        policy.WithOrigins(corsOrigins)
                              .AllowAnyMethod()
                              .AllowAnyHeader()
                              .AllowCredentials();
                    });
                });

                var keysDirectory = Path.Combine(builder.Environment.ContentRootPath, "DataProtection-Keys");
                if (!Directory.Exists(keysDirectory))
                {
                    Directory.CreateDirectory(keysDirectory);
                }

                builder.Services.AddDataProtection()
                    .PersistKeysToFileSystem(new DirectoryInfo(keysDirectory))
                    .SetApplicationName("AppPlatform");

                builder.Services.AddResponseCompression(options =>
                {
                    options.EnableForHttps = true;
                    options.Providers.Add<BrotliCompressionProvider>();
                    options.Providers.Add<GzipCompressionProvider>();
                });

                var app = builder.Build();

                // 1. Process proxy headers first
                app.UseForwardedHeaders();

                // 2. Catch ALL exceptions as early as possible
                app.UseExceptionHandler();

                // 3. Database & Static files
                await app.UseDatabaseInitializationAsync();
                app.UseResponseCompression();
                app.UseSpaStaticRouting();

                if (app.Environment.IsDevelopment())
                {
                    app.MapOpenApi();
                }
                else
                {
                    app.UseHsts();
                }

                if (!app.Environment.IsDevelopment())
                {
                    app.UseHttpsRedirection();
                }

                // 4. Apply security headers globally before any routing/auth failures occur
                app.UseSecurityHeaders();

                // 5. Routing must come BEFORE Cors and Rate Limiting
                app.UseRouting();

                // 6. Cors must sit between Routing and Authorization
                app.UseCors("AllowFrontend");

                // 7. Rate limiting (requires routing data)
                app.UseRateLimiter();

                // 8. Auth
                app.UseAuthentication();
                app.UseAuthorization();

                app.MapHealthChecks("/health");
                app.MapHub<NotificationHub>("/hubs/notifications");
                app.MapApplicationEndpoints();
                app.MapFeatureEndpoints();
                app.UseSpaFallbackRouting();

                await app.RunAsync();
            }
            catch (Exception ex)
            {
                Log.Fatal(ex, "Application startup failed");
                throw;
            }
            finally
            {
                Log.CloseAndFlush();
            }
        }

        private static void ValidateRequiredConfiguration(IConfiguration configuration)
        {
            var missing = new List<string>();

            if (string.IsNullOrWhiteSpace(configuration["Jwt:Secret"]))
                missing.Add("Jwt:Secret");

            if (string.IsNullOrWhiteSpace(configuration["SecuritySettings:EncryptionKey"]))
                missing.Add("SecuritySettings:EncryptionKey");

            var provider = configuration.GetValue("DatabaseProvider", "SqlServer");
            if (provider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
            {
                var pgConn = configuration.GetConnectionString("PostgresConnection")
                          ?? configuration.GetConnectionString("DefaultConnection");
                if (string.IsNullOrWhiteSpace(pgConn))
                    missing.Add("ConnectionStrings:PostgresConnection (or DefaultConnection)");
            }
            else if (!provider.Equals("InMemory", StringComparison.OrdinalIgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(configuration.GetConnectionString("DefaultConnection")))
                    missing.Add("ConnectionStrings:DefaultConnection");
            }

            if (missing.Count > 0)
            {
                var message = $"Missing required configuration values: {string.Join(", ", missing)}. " +
                    "Set them via dotnet user-secrets (dev), environment variables (production), or appsettings.";
                throw new InvalidOperationException(message);
            }
        }

        private static Dictionary<string, string?> LoadDotEnv(string contentRootPath, string environmentName)
        {
            var collection = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);

            var candidates = new List<string> { ".env" };

            if (!string.IsNullOrWhiteSpace(environmentName))
            {
                candidates.Add($".env.{environmentName}");
                candidates.Add($".env.{environmentName.ToLowerInvariant()}");
            }

            candidates.Add(".env.local");
            if (!string.IsNullOrWhiteSpace(environmentName))
            {
                candidates.Add($".env.{environmentName.ToLowerInvariant()}.local");
            }

            var roots = new[]
            {
                contentRootPath,
                Directory.GetCurrentDirectory(),
                Path.Combine(contentRootPath, "..")
            }.Distinct();

            foreach (var candidate in candidates.Distinct(StringComparer.OrdinalIgnoreCase))
            {
                foreach (var root in roots)
                {
                    var fullPath = Path.Combine(root, candidate);
                    if (File.Exists(fullPath))
                    {
                        ParseAndSetEnvFile(fullPath, collection);
                        break;
                    }
                }
            }

            return collection;
        }

        private static void ParseAndSetEnvFile(string envPath, Dictionary<string, string?> collection)
        {
            foreach (var line in File.ReadAllLines(envPath))
            {
                var trimmed = line.Trim();
                if (string.IsNullOrWhiteSpace(trimmed) || trimmed.StartsWith('#'))
                    continue;

                var separatorIndex = trimmed.IndexOf('=');
                if (separatorIndex <= 0) continue;

                var key = trimmed.Substring(0, separatorIndex).Trim();
                var value = trimmed.Substring(separatorIndex + 1).Trim();

                if ((value.StartsWith('"') && value.EndsWith('"')) ||
                    (value.StartsWith('\'') && value.EndsWith('\'')))
                {
                    value = value.Substring(1, value.Length - 2);
                }

                if (!string.IsNullOrEmpty(key))
                {
                    Environment.SetEnvironmentVariable(key, value);
                    collection[key] = value;
                    if (key.Contains("__"))
                    {
                        var colonKey = key.Replace("__", ":");
                        collection[colonKey] = value;
                        try
                        {
                            Environment.SetEnvironmentVariable(colonKey, value);
                        }
                        catch
                        {
                            // Ignore OS limitations on colon-delimited env var names
                        }
                    }
                }
            }
        }
    }
}