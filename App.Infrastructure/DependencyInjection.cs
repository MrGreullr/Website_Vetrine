using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Sockets;
using System.Security.Claims;
using System.Text;
using App.Application.Configuration;
using App.Application.Interfaces.Auditing;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Caching;
using App.Application.Interfaces.Email;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Notification;
using App.Application.Interfaces.Catalog;
using App.Application.Interfaces.Repositories;
using App.Application.Interfaces.Sequencing;
using App.Application.Interfaces.Settings;
using App.Application.Interfaces.VisitorSubmissions;
using App.Application.Security;
using App.Infrastructure.Identity;
using App.Infrastructure.Notifications;
using App.Infrastructure.Persistence;
using App.Infrastructure.Persistence.Interceptors;
using App.Infrastructure.Repositories;
using App.Infrastructure.Security;
using App.Infrastructure.Services.Auditing;
using App.Application.Interfaces.Archive;
using App.Infrastructure.Services.Archive;
using App.Infrastructure.Services.Email;
using App.Infrastructure.Services.Media;
using App.Infrastructure.Services.Catalog;
using App.Infrastructure.Services.Sequencing;
using App.Infrastructure.Services.Settings;
using App.Infrastructure.Services.VisitorSubmissions;
using App.Infrastructure.Services.Workers;

namespace App.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
        {
            var useMockEmail = configuration.GetValue<bool>("EmailSettings:UseMock", true);

            JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

            services.AddHttpContextAccessor();
            services.AddAppDatabase(configuration);
            services.AddDataProtection();
            services.AddMemoryCache();

            // Global cache invalidator for targeted eviction
            services.AddSingleton<ICacheInvalidator, CacheInvalidator>();

            services.AddIdentityCore<ApplicationUser>(options =>
            {
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.Password.RequiredLength = 6;
                options.User.RequireUniqueEmail = true;
            })
            .AddRoles<ApplicationRole>()
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddDefaultTokenProviders();

            var jwtSecret = configuration["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt:Secret is required.");
            var jwtIssuer = configuration["Jwt:ValidIssuer"] ?? configuration["Jwt:Issuer"] ?? "AppPlatform";
            var jwtAudience = configuration["Jwt:ValidAudience"] ?? configuration["Jwt:Audience"] ?? "AppPlatformClient";

            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.SaveToken = true;
                options.RequireHttpsMetadata = true;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtIssuer,
                    ValidAudience = jwtAudience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                    RoleClaimType = ClaimTypes.Role,
                    NameClaimType = ClaimTypes.NameIdentifier
                };

                options.Events = new JwtBearerEvents
                {
                    // Allow JWT to be read from httpOnly cookie as primary transport,
                    // and from query string for SignalR WebSocket connections.
                    OnMessageReceived = context =>
                    {
                        var accessToken = context.Request.Query["access_token"];
                        var path = context.HttpContext.Request.Path;

                        if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                        {
                            context.Token = accessToken;
                        }
                        else if (context.Request.Cookies.ContainsKey("access_token"))
                        {
                            context.Token = context.Request.Cookies["access_token"];
                        }
                        return Task.CompletedTask;
                    },

                    OnTokenValidated = async context =>
                    {
                        var userManager = context.HttpContext.RequestServices.GetRequiredService<UserManager<ApplicationUser>>();
                        var dbContext = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
                        var cache = context.HttpContext.RequestServices.GetRequiredService<IMemoryCache>();
                        var cacheInvalidator = context.HttpContext.RequestServices.GetRequiredService<ICacheInvalidator>();

                        // --- 1. Token Blacklist Validation ---
                        var jti = context.Principal?.FindFirstValue(JwtRegisteredClaimNames.Jti);
                        if (!string.IsNullOrEmpty(jti))
                        {
                            var blacklistKey = CacheKeys.JwtBlacklist(jti);
                            var isBlacklisted = await cache.GetOrCreateAsync(blacklistKey, async entry =>
                            {
                                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                                cacheInvalidator.TrackKey(blacklistKey);
                                return await dbContext.JwtBlacklists.AnyAsync(b => b.TokenId == jti);
                            });

                            if (isBlacklisted)
                            {
                                context.Fail("This token has been logged out/revoked.");
                                return;
                            }
                        }

                        // --- 2. User Restricted Status & Security Stamp Validation ---
                        var userId = context.Principal?.FindFirstValue("sub")
                                  ?? context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);

                        if (!string.IsNullOrEmpty(userId))
                        {
                            var restrictedKey = CacheKeys.UserRestricted(userId);
                            var isUserRestricted = await cache.GetOrCreateAsync(restrictedKey, async entry =>
                            {
                                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                                cacheInvalidator.TrackKey(restrictedKey);
                                var user = await userManager.FindByIdAsync(userId);
                                return user == null || !user.IsActive || (user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow);
                            });

                            if (isUserRestricted)
                            {
                                context.Fail("Account restricted.");
                                return;
                            }

                            var tokenSecurityStamp = context.Principal?.FindFirstValue("security_stamp");
                            if (!string.IsNullOrEmpty(tokenSecurityStamp))
                            {
                                var stampKey = CacheKeys.UserSecurityStamp(userId);
                                var currentSecurityStamp = await cache.GetOrCreateAsync(stampKey, async entry =>
                                {
                                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                                    cacheInvalidator.TrackKey(stampKey);
                                    var user = await userManager.FindByIdAsync(userId);
                                    return user?.SecurityStamp;
                                });

                                if (!string.IsNullOrEmpty(currentSecurityStamp) &&
                                    !string.Equals(tokenSecurityStamp, currentSecurityStamp, StringComparison.Ordinal))
                                {
                                    context.Fail("Session invalidated due to security stamp update.");
                                    return;
                                }
                            }
                        }
                    }
                };
            });

            services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();
            services.AddScoped<IAuthorizationHandler, PermissionAuthorizationHandler>();
            services.AddAuthorization();

            if (useMockEmail)
            {
                services.AddScoped<IEmailService, ConsoleEmailService>();
            }
            else
            {
                services.AddScoped<IEmailService, SmtpEmailService>();
            }

            services.AddScoped<IAuthService, AuthService>();
            services.AddScoped<IWebAuthnService, WebAuthnService>();
            services.AddScoped<IUserService, UserService>();
            services.AddScoped<IRoleService, RoleService>();
            services.AddTransient<ICurrentUserService, CurrentUserService>();

            services.AddScoped<ISaveChangesInterceptor, AuditableEntityInterceptor>();
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            services.AddScoped(typeof(IRepository<>), typeof(Repository<>));

            services.AddScoped<ISystemSettingsService, SystemSettingsService>();

            services.AddScoped<INotificationService, NotificationService>();
            services.AddSingleton<INotificationDispatchQueue, NotificationDispatchQueue>();
            services.AddSingleton<IUserIdProvider, SubOrNameIdentifierUserIdProvider>();
            services.AddHostedService<NotificationBackgroundWorker>();

            services.AddScoped<ICorrelationContext, CorrelationContext>();
            services.AddScoped<IAuditService, ServerAuditService>();
            services.AddScoped<ISecurityAuditService, ServerSecurityAuditService>();
            services.AddHostedService<AuditProcessingWorker>();
            services.Configure<AuditWorkerOptions>(configuration.GetSection(AuditWorkerOptions.SectionName));

            services.AddScoped<ISequenceService, ServerSequenceService>();

            services.AddScoped<IMediaQueryService, MediaQueryService>();
            services.AddScoped<IMediaCommandService, MediaCommandService>();
            services.AddScoped<IMediaStreamService, MediaStreamService>();

            services.AddScoped<IMediaProcessor, MediaProcessor>();
            services.AddScoped<ICatalogItemService, CatalogItemService>();
            services.AddScoped<CatalogDataNormalizationService>();
            services.AddHostedService<UnattachedMediaCleanupWorker>();

            services.AddHostedService<MediaJobReconciler>();
            services.AddScoped<IVisitorSubmissionService, VisitorSubmissionService>();
            services.AddScoped<IArchiveService, ArchiveService>();

            services.AddMediaStorageProviders(configuration);
            services.AddHttpClient("MediaExternal", client =>
            {
                client.Timeout = TimeSpan.FromSeconds(15);
            }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
            {
                // Prevent SSRF via 3xx redirects
                AllowAutoRedirect = false,

                // Custom TCP connection logic to defeat DNS Rebinding
                ConnectCallback = async (context, cancellationToken) =>
                {
                    // 1. Manually resolve the hostname once
                    var addresses = await Dns.GetHostAddressesAsync(context.DnsEndPoint.Host, cancellationToken);

                    if (addresses.Length == 0)
                    {
                        throw new HttpRequestException($"Host {context.DnsEndPoint.Host} is unresolvable.");
                    }

                    // 2. Validate EVERY resolved IP against your security rules
                    if (!addresses.All(SafeUrlValidator.IsPublicIp))
                    {
                        throw new HttpRequestException("DNS Rebinding protection triggered: Host resolved to a restricted internal IP address.");
                    }

                    // 3. Connect to the validated IP directly
                    Socket? socket = null;
                    Exception? lastException = null;

                    // Try connecting to the valid addresses sequentially (standard dual-stack fallback)
                    foreach (var address in addresses)
                    {
                        socket = new Socket(address.AddressFamily, SocketType.Stream, ProtocolType.Tcp);
                        try
                        {
                            // By connecting to the 'address' instead of the hostname, we skip the second DNS lookup
                            await socket.ConnectAsync(address, context.DnsEndPoint.Port, cancellationToken);

                            // Return the stream; SocketsHttpHandler will automatically handle TLS over this stream if it's HTTPS
                            return new NetworkStream(socket, ownsSocket: true);
                        }
                        catch (Exception ex)
                        {
                            socket.Dispose();
                            lastException = ex;
                        }
                    }

                    throw lastException ?? new HttpRequestException("Failed to connect to any resolved IP address.");
                }
            });
            return services;
        }
    }
}

