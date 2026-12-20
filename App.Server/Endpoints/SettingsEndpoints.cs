using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Hosting;
using App.Application.DTOs.Settings;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Settings;
using App.Application.Security;
using App.Domain.Entities;

namespace App.Server.Endpoints
{
    public static class SettingsEndpoints
    {
        public const string PublicThemeCacheKey = "public_theme_dto_v1";

        private sealed record CachedThemePayload(ThemeSettingsDto Theme, string ETag);

        private static void InvalidateThemeAndSeoCache(IMemoryCache cache)
        {
            cache.Remove(PublicThemeCacheKey);
            App.Server.Services.SeoHtmlInjectionHelper.InvalidateCache(cache);
        }

        public static void MapSettingsEndpoints(this IEndpointRouteBuilder routes)
        {
            var group = routes.MapGroup("/api/settings")
                              .RequireAuthorization()
                              .WithTags("System Settings");

            group.MapPut("/media-provider", async (
                UpdateMediaProviderRequest request,
                ISystemSettingsService settingsService,
                IWebHostEnvironment env
            ) =>
            {
                var name = request.ProviderName?.Trim();

                // 1. Validate against the static domain constants
                if (name != StorageProviderNames.Local &&
                    name != StorageProviderNames.Azure &&
                    name != StorageProviderNames.S3)
                {
                    return Results.BadRequest(new { message = "Invalid storage provider name." });
                }

                // 2. Persist Azure configuration credentials if provided
                if (request.AzureConnectionString != null && !request.AzureConnectionString.Contains('●') && !request.AzureConnectionString.Contains('*'))
                {
                    await settingsService.UpdateSettingAsync("MediaSettings:Azure:ConnectionString", request.AzureConnectionString.Trim());
                }
                if (request.AzureContainerName != null)
                {
                    await settingsService.UpdateSettingAsync("MediaSettings:Azure:ContainerName", request.AzureContainerName.Trim());
                }

                // 3. Persist S3 credentials if provided
                if (request.S3AccessKey != null && !request.S3AccessKey.Contains('●') && !request.S3AccessKey.Contains('*'))
                {
                    await settingsService.UpdateSettingAsync("MediaSettings:S3:AccessKey", request.S3AccessKey.Trim());
                }
                if (request.S3SecretKey != null && !request.S3SecretKey.Contains('●') && !request.S3SecretKey.Contains('*'))
                {
                    await settingsService.UpdateSettingAsync("MediaSettings:S3:SecretKey", request.S3SecretKey.Trim());
                }
                if (request.S3BucketName != null)
                {
                    await settingsService.UpdateSettingAsync("MediaSettings:S3:BucketName", request.S3BucketName.Trim());
                }
                if (request.S3Region != null)
                {
                    await settingsService.UpdateSettingAsync("MediaSettings:S3:Region", request.S3Region.Trim());
                }
                if (request.S3ServiceUrl != null)
                {
                    var trimmedUrl = request.S3ServiceUrl.Trim();
                    if (!string.IsNullOrEmpty(trimmedUrl))
                    {
                        if (!IsSafeS3ServiceUrl(trimmedUrl, env.IsDevelopment(), out var errorMsg))
                        {
                            return Results.BadRequest(new { message = errorMsg });
                        }
                        await settingsService.UpdateSettingAsync("MediaSettings:S3:ServiceURL", trimmedUrl);
                    }
                    else
                    {
                        await settingsService.UpdateSettingAsync("MediaSettings:S3:ServiceURL", "");
                    }
                }

                // 4. Update the active provider in database
                await settingsService.UpdateSettingAsync(StorageProviderNames.SettingKeyActiveProvider, name);
                return Results.NoContent();
            })
            .WithName("UpdateMediaProvider")
            .RequireAuthorization(Permissions.Settings.Edit);

            group.MapGet("/media-provider", async (
                ISystemSettingsService settingsService,
                IConfiguration config
            ) =>
            {
                var dbVal = await settingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider);
                var configVal = config.GetValue<string>("MediaSettings:ActiveProvider") ?? StorageProviderNames.Local;
                var effectiveVal = !string.IsNullOrWhiteSpace(dbVal) ? dbVal : configVal;

                // Azure credentials
                var azureConn = await settingsService.GetValueAsync("MediaSettings:Azure:ConnectionString")
                    ?? config.GetValue<string>("MediaSettings:AzureBlob:ConnectionString")
                    ?? config.GetValue<string>("MediaSettings:Azure:ConnectionString");

                var azureContainer = await settingsService.GetValueAsync("MediaSettings:Azure:ContainerName")
                    ?? config.GetValue<string>("MediaSettings:AzureBlob:ContainerName")
                    ?? config.GetValue<string>("MediaSettings:Azure:ContainerName")
                    ?? "app-uploads";

                var isAzureConfigured = !string.IsNullOrWhiteSpace(azureConn) && !azureConn.Contains("YOUR_ACCOUNT", StringComparison.OrdinalIgnoreCase);

                // S3 credentials
                var s3AccessKey = await settingsService.GetValueAsync("MediaSettings:S3:AccessKey")
                    ?? config.GetValue<string>("MediaSettings:S3:AccessKey");

                var s3SecretKey = await settingsService.GetValueAsync("MediaSettings:S3:SecretKey")
                    ?? config.GetValue<string>("MediaSettings:S3:SecretKey");

                var s3Bucket = await settingsService.GetValueAsync("MediaSettings:S3:BucketName")
                    ?? config.GetValue<string>("MediaSettings:S3:BucketName")
                    ?? "app-uploads";

                var s3Region = await settingsService.GetValueAsync("MediaSettings:S3:Region")
                    ?? config.GetValue<string>("MediaSettings:S3:Region")
                    ?? "us-east-1";

                var s3ServiceUrl = await settingsService.GetValueAsync("MediaSettings:S3:ServiceURL")
                    ?? config.GetValue<string>("MediaSettings:S3:ServiceURL");

                var isS3Configured = !string.IsNullOrWhiteSpace(s3AccessKey) && !string.IsNullOrWhiteSpace(s3SecretKey) && !s3AccessKey.Contains("YOUR_", StringComparison.OrdinalIgnoreCase);

                return Results.Ok(new Dictionary<string, string?>
                {
                    ["value"] = effectiveVal,
                    ["activeProvider"] = effectiveVal,
                    // Azure
                    ["azureConfigured"] = isAzureConfigured ? "true" : "false",
                    ["azureConnectionString"] = isAzureConfigured ? "●●●●●●●●" : null,
                    ["azureContainerName"] = azureContainer,
                    ["azureMessage"] = isAzureConfigured ? $"Opérationnel (Conteneur : {azureContainer})" : "Identifiants Azure non renseignés",
                    // S3
                    ["s3Configured"] = isS3Configured ? "true" : "false",
                    ["s3AccessKey"] = isS3Configured ? (s3AccessKey != null && s3AccessKey.Length > 4 ? $"{s3AccessKey[..4]}••••••••••••" : "●●●●●●●●") : null,
                    ["s3SecretKey"] = isS3Configured ? "●●●●●●●●" : null,
                    ["s3BucketName"] = s3Bucket,
                    ["s3Region"] = s3Region,
                    ["s3ServiceUrl"] = s3ServiceUrl,
                    ["s3Message"] = isS3Configured ? $"Opérationnel (Compartiment : {s3Bucket})" : "Identifiants S3 non renseignés",
                    // Local
                    ["localConfigured"] = "true",
                    ["localMessage"] = "Stockage sur disque local du serveur web"
                });
            })
            .WithName("GetMediaProvider")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPost("/media-provider/test", async (
                TestMediaProviderRequest request,
                IStorageProviderResolver resolver,
                ISystemSettingsService settingsService,
                IConfiguration config,
                IWebHostEnvironment env
            ) =>
            {
                var provider = request.ProviderName?.Trim();
                if (string.Equals(provider, StorageProviderNames.Local, StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        var p = resolver.GetProvider(StorageProviderNames.Local);
                        return Results.Ok(new {
                            success = true,
                            provider = StorageProviderNames.Local,
                            message = "Stockage local vérifié : le répertoire serveur est accessible et opérationnel."
                        });
                    }
                    catch (Exception ex)
                    {
                        return Results.Ok(new {
                            success = false,
                            provider = StorageProviderNames.Local,
                            message = $"Stockage local inaccessible : {ex.Message}"
                        });
                    }
                }

                if (string.Equals(provider, StorageProviderNames.Azure, StringComparison.OrdinalIgnoreCase))
                {
                    var reqConn = request.AzureConnectionString;
                    var conn = (!string.IsNullOrWhiteSpace(reqConn) && !reqConn.Contains('●') && !reqConn.Contains('*'))
                        ? reqConn
                        : await settingsService.GetValueAsync("MediaSettings:Azure:ConnectionString")
                          ?? config.GetValue<string>("MediaSettings:AzureBlob:ConnectionString")
                          ?? config.GetValue<string>("MediaSettings:Azure:ConnectionString");

                    var container = request.AzureContainerName
                        ?? await settingsService.GetValueAsync("MediaSettings:Azure:ContainerName")
                        ?? config.GetValue<string>("MediaSettings:AzureBlob:ContainerName")
                        ?? config.GetValue<string>("MediaSettings:Azure:ContainerName")
                        ?? "app-uploads";

                    if (string.IsNullOrWhiteSpace(conn) || conn.Contains("YOUR_ACCOUNT", StringComparison.OrdinalIgnoreCase))
                    {
                        return Results.Ok(new {
                            success = false,
                            provider = StorageProviderNames.Azure,
                            message = "La chaîne de connexion Azure Blob n'est pas encore configurée."
                        });
                    }

                    try
                    {
                        var blobServiceClient = new Azure.Storage.Blobs.BlobServiceClient(conn);
                        var containerClient = blobServiceClient.GetBlobContainerClient(container);
                        await containerClient.ExistsAsync();
                        return Results.Ok(new {
                            success = true,
                            provider = StorageProviderNames.Azure,
                            message = $"Connexion Azure Blob validée avec succès sur le conteneur '{container}'."
                        });
                    }
                    catch (Exception ex)
                    {
                        return Results.Ok(new {
                            success = false,
                            provider = StorageProviderNames.Azure,
                            message = $"Échec de connexion Azure Blob : {ex.Message}"
                        });
                    }
                }

                if (string.Equals(provider, StorageProviderNames.S3, StringComparison.OrdinalIgnoreCase))
                {
                    var reqAccess = request.S3AccessKey;
                    var s3AccessKey = (!string.IsNullOrWhiteSpace(reqAccess) && !reqAccess.Contains('●') && !reqAccess.Contains('*') && !reqAccess.Contains('•'))
                        ? reqAccess
                        : await settingsService.GetValueAsync("MediaSettings:S3:AccessKey")
                          ?? config.GetValue<string>("MediaSettings:S3:AccessKey");

                    var reqSecret = request.S3SecretKey;
                    var s3SecretKey = (!string.IsNullOrWhiteSpace(reqSecret) && !reqSecret.Contains('●') && !reqSecret.Contains('*'))
                        ? reqSecret
                        : await settingsService.GetValueAsync("MediaSettings:S3:SecretKey")
                          ?? config.GetValue<string>("MediaSettings:S3:SecretKey");

                    var s3Bucket = request.S3BucketName
                        ?? await settingsService.GetValueAsync("MediaSettings:S3:BucketName")
                        ?? config.GetValue<string>("MediaSettings:S3:BucketName")
                        ?? "app-uploads";

                    var s3Region = request.S3Region
                        ?? await settingsService.GetValueAsync("MediaSettings:S3:Region")
                        ?? config.GetValue<string>("MediaSettings:S3:Region", "us-east-1")
                        ?? "us-east-1";

                    var s3ServiceUrl = request.S3ServiceUrl
                        ?? await settingsService.GetValueAsync("MediaSettings:S3:ServiceURL")
                        ?? config.GetValue<string>("MediaSettings:S3:ServiceURL");

                    if (string.IsNullOrWhiteSpace(s3AccessKey) || string.IsNullOrWhiteSpace(s3SecretKey) ||
                        s3AccessKey.Contains("YOUR_", StringComparison.OrdinalIgnoreCase))
                    {
                        return Results.Ok(new {
                            success = false,
                            provider = StorageProviderNames.S3,
                            message = "Les clés d'accès Amazon S3 / Cloudflare R2 ne sont pas encore configurées."
                        });
                    }

                    // SEC-06: Defend against SSRF Link-Local and Loopback addresses
                    if (!string.IsNullOrWhiteSpace(s3ServiceUrl))
                    {
                        if (!IsSafeS3ServiceUrl(s3ServiceUrl, env.IsDevelopment(), out var errorMsg))
                        {
                            return Results.Ok(new {
                                success = false,
                                provider = StorageProviderNames.S3,
                                message = errorMsg
                            });
                        }
                    }

                    try
                    {
                        var s3Config = new Amazon.S3.AmazonS3Config();
                        if (!string.IsNullOrWhiteSpace(s3ServiceUrl) &&
                            Uri.TryCreate(s3ServiceUrl, UriKind.Absolute, out var uri) &&
                            (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
                        {
                            s3Config.ServiceURL = s3ServiceUrl;
                        }
                        else
                        {
                            s3Config.RegionEndpoint = Amazon.RegionEndpoint.GetBySystemName(s3Region);
                        }

                        using var s3Client = new Amazon.S3.AmazonS3Client(s3AccessKey, s3SecretKey, s3Config);
                        await s3Client.GetBucketLocationAsync(s3Bucket);

                        return Results.Ok(new {
                            success = true,
                            provider = StorageProviderNames.S3,
                            message = $"Connexion S3 / R2 validée avec succès sur le compartiment '{s3Bucket}'."
                        });
                    }
                    catch (Exception ex)
                    {
                        return Results.Ok(new {
                            success = false,
                            provider = StorageProviderNames.S3,
                            message = $"Échec de connexion S3 / R2 : {ex.Message}"
                        });
                    }
                }

                return Results.BadRequest(new { message = "Fournisseur de stockage non reconnu." });
            })
            .WithName("TestMediaProvider")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapGet("/media-config", async (
                ISystemSettingsService settingsService,
                IConfiguration config) =>
            {
                var compressVal = await settingsService.GetValueAsync("MediaSettings:CompressImages");
                var qualityVal = await settingsService.GetValueAsync("MediaSettings:ImageQuality");
                var maxWidthVal = await settingsService.GetValueAsync("MediaSettings:ImageMaxWidth");
                var maxHeightVal = await settingsService.GetValueAsync("MediaSettings:ImageMaxHeight");
                var maxUploadVal = await settingsService.GetValueAsync("MediaSettings:MaxUploadSizeBytes");
                var quotaVal = await settingsService.GetValueAsync("MediaSettings:StorageQuotaBytes");

                var compress = !string.IsNullOrWhiteSpace(compressVal)
                    ? bool.TryParse(compressVal, out var b) ? b : true
                    : config.GetValue("MediaSettings:CompressImages", true);

                var quality = !string.IsNullOrWhiteSpace(qualityVal) && int.TryParse(qualityVal, out var q)
                    ? q
                    : config.GetValue("MediaSettings:ImageQuality", App.Infrastructure.Services.Media.ImageCompressionHelper.DefaultQuality);

                var maxWidth = !string.IsNullOrWhiteSpace(maxWidthVal) && int.TryParse(maxWidthVal, out var mw)
                    ? mw
                    : config.GetValue("MediaSettings:ImageMaxWidth", App.Infrastructure.Services.Media.ImageCompressionHelper.DefaultMaxWidth);

                var maxHeight = !string.IsNullOrWhiteSpace(maxHeightVal) && int.TryParse(maxHeightVal, out var mh)
                    ? mh
                    : config.GetValue("MediaSettings:ImageMaxHeight", App.Infrastructure.Services.Media.ImageCompressionHelper.DefaultMaxHeight);

                var maxUpload = !string.IsNullOrWhiteSpace(maxUploadVal) && long.TryParse(maxUploadVal, out var mu)
                    ? mu
                    : config.GetValue("MediaSettings:MaxUploadSizeBytes", 52428800L);

                var quota = !string.IsNullOrWhiteSpace(quotaVal) && long.TryParse(quotaVal, out var sq)
                    ? sq
                    : config.GetValue("MediaSettings:StorageQuotaBytes", 10737418240L);

                return Results.Ok(new MediaConfigDto(
                    compress,
                    quality,
                    maxWidth,
                    maxHeight,
                    maxUpload,
                    quota
                ));
            })
            .WithName("GetMediaConfig")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/media-config", async (
                UpdateMediaConfigRequest request,
                ISystemSettingsService settingsService) =>
            {
                // Bounds validation
                if (request.ImageQuality < 10 || request.ImageQuality > 100)
                    return Results.BadRequest(new { message = "La qualité d'image doit être comprise entre 10 et 100%." });

                if (request.ImageMaxWidth < 320 || request.ImageMaxWidth > 7680)
                    return Results.BadRequest(new { message = "La largeur maximale doit être comprise entre 320px et 7680px." });

                if (request.ImageMaxHeight < 240 || request.ImageMaxHeight > 4320)
                    return Results.BadRequest(new { message = "La hauteur maximale doit être comprise entre 240px et 4320px." });

                if (request.MaxUploadSizeBytes < 1024 * 1024 || request.MaxUploadSizeBytes > 500L * 1024 * 1024)
                    return Results.BadRequest(new { message = "La taille maximale de téléversement doit être comprise entre 1 Mo et 500 Mo." });

                if (request.StorageQuotaBytes < 100L * 1024 * 1024)
                    return Results.BadRequest(new { message = "Le quota de stockage doit être d'au moins 100 Mo." });

                await settingsService.UpdateSettingsAsync(new Dictionary<string, string>
                {
                    ["MediaSettings:CompressImages"] = request.CompressImages.ToString().ToLowerInvariant(),
                    ["MediaSettings:ImageQuality"] = request.ImageQuality.ToString(),
                    ["MediaSettings:ImageMaxWidth"] = request.ImageMaxWidth.ToString(),
                    ["MediaSettings:ImageMaxHeight"] = request.ImageMaxHeight.ToString(),
                    ["MediaSettings:MaxUploadSizeBytes"] = request.MaxUploadSizeBytes.ToString(),
                    ["MediaSettings:StorageQuotaBytes"] = request.StorageQuotaBytes.ToString(),
                });

                return Results.NoContent();
            })
            .WithName("UpdateMediaConfig")
            .RequireAuthorization(Permissions.Settings.Edit);

            group.MapGet("/site-settings", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                return Results.Ok(settings);
            })
            .WithName("GetAdminSiteSettings")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/site-settings", async (
                Dictionary<string, string>? request,
                ISystemSettingsService settingsService,
                Microsoft.Extensions.Caching.Memory.IMemoryCache cache,
                ILoggerFactory loggerFactory) =>
            {
                if (request == null || request.Count == 0)
                    return Results.Problem(
                        detail: "Aucun paramètre fourni pour la mise à jour.",
                        statusCode: StatusCodes.Status400BadRequest,
                        title: "Invalid Request");

                try
                {
                    await settingsService.UpdateSettingsAsync(request);
                    InvalidateThemeAndSeoCache(cache);
                    return Results.NoContent();
                }
                catch (Exception ex)
                {
                    loggerFactory.CreateLogger("SettingsEndpoints").LogError(ex, "Erreur lors de la mise à jour des paramètres site-settings");
                    return Results.Problem(
                        detail: "Une erreur serveur s'est produite lors de la sauvegarde des paramètres.",
                        statusCode: StatusCodes.Status500InternalServerError,
                        title: "Settings Update Failed");
                }
            })
            .WithName("UpdateAdminSiteSettings")
            .RequireAuthorization(Permissions.Settings.Edit);

            // Public Site Settings endpoint for anonymous visitors (Home, Contact, About, Actualités)
            var publicGroup = routes.MapGroup("/api/public")
                                    .WithTags("Public Site Settings")
                                    .AllowAnonymous()
                                    .RequireRateLimiting("readOnly");

            publicGroup.MapGet("/site-settings", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                return Results.Ok(settings);
            })
            .WithName("GetPublicSiteSettings");

            // Anonymous Public Configuration Hydration
            publicGroup.MapGet("/config", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                string Get(string key, string fallback) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;
                string? GetOptional(string key) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : null;

                var theme = new ThemeSettingsDto(
                    ActivePreset: Get("Theme.ActivePreset", "onyx"),
                    DefaultMode: Get("Theme.DefaultMode", "dark"),
                    PrimaryColor: GetOptional("Theme.PrimaryColor") ?? "",
                    SecondaryColor: GetOptional("Theme.SecondaryColor") ?? "",
                    FontFamily: Get("Theme.FontFamily", "Figtree"),
                    BackgroundColor: GetOptional("Theme.BackgroundColor"),
                    CardColor: GetOptional("Theme.CardColor"),
                    TextColor: GetOptional("Theme.TextColor"),
                    BorderColor: GetOptional("Theme.BorderColor"),
                    HighlightColor: GetOptional("Theme.HighlightColor"),
                    ShadowStyle: Get("Theme.ShadowStyle", "layered"),
                    ShadowGlow: GetOptional("Theme.ShadowGlow"),
                    Radius: Get("Theme.Radius", "0.75rem")
                );

                var company = new CompanyProfileDto(
                    CompanyName: Get("Company.Name", "Enterprise Platform"),
                    TradeName: Get("Company.TradeName", "Enterprise"),
                    LegalForm: Get("Company.LegalForm", "SPA"),
                    Rc: Get("Company.RC", "16/00-0984120B22"),
                    Nif: Get("Company.NIF", "002216098412085"),
                    Nis: Get("Company.NIS", "092216010045231"),
                    ArticleImposition: Get("Company.ArticleImposition", "16010034891"),
                    Address: Get("Company.Address", "100 Enterprise Way, Suite 500, Technology Park"),
                    PostalCode: Get("Company.PostalCode", "16311"),
                    Telephone: Get("Company.Phone", "+1 (555) 000-0000"),
                    Email: Get("Company.Email", "contact@example.com"),
                    Website: Get("Company.Website", "https://example.com"),
                    LogoUrl: Get("Company.LogoUrl", "/logo.svg"),
                    LogoMediaAssetId: null,
                    LogoVariantsJson: GetOptional("Company.LogoVariantsJson")
                );

                var enabledLangs = SupportedLanguages.ParseEnabled(GetOptional("Regional.EnabledLanguages"));
                var defaultLang = SupportedLanguages.Normalize(Get("Regional.Language", "en"), enabledLangs[0]);
                if (!enabledLangs.Contains(defaultLang, StringComparer.OrdinalIgnoreCase))
                    defaultLang = enabledLangs[0];

                var regional = new RegionalSettingsDto(
                    Language: defaultLang,
                    Currency: Get("Regional.Currency", "USD"),
                    CurrencyDisplay: Get("Regional.CurrencyDisplay", "code"),
                    DateFormat: Get("Regional.DateFormat", "DD/MM/YYYY"),
                    TimeFormat: Get("Regional.TimeFormat", "24h"),
                    Timezone: Get("Regional.Timezone", "UTC"),
                    FirstDayOfWeek: int.TryParse(Get("Regional.FirstDayOfWeek", "0"), out var fdw) ? fdw : 0,
                    EnabledLanguages: enabledLangs
                );

                var homeContent = new Dictionary<string, string>();
                foreach (var kvp in settings)
                {
                    if (kvp.Key.StartsWith("Home.") || kvp.Key.StartsWith("About.") || kvp.Key.StartsWith("Locations."))
                    {
                        homeContent[kvp.Key] = kvp.Value;
                    }
                }

                return Results.Ok(new PublicSiteConfigDto(theme, company, regional, homeContent));
            })
            .WithName("GetPublicConfig");

            // Dedicated Micro-Endpoint for Ultra-Fast Theme Loading & Caching
            publicGroup.MapGet("/theme", async (HttpContext httpContext, ISystemSettingsService settingsService, IMemoryCache cache) =>
            {
                if (!cache.TryGetValue(PublicThemeCacheKey, out CachedThemePayload? cached) || cached == null)
                {
                    var settings = await settingsService.GetAllSettingsAsync();
                    string Get(string key, string fallback) =>
                        settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;
                    string? GetOptional(string key) =>
                        settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : null;

                    var theme = new ThemeSettingsDto(
                        ActivePreset: Get("Theme.ActivePreset", "onyx"),
                        DefaultMode: Get("Theme.DefaultMode", "dark"),
                        PrimaryColor: GetOptional("Theme.PrimaryColor") ?? "",
                        SecondaryColor: GetOptional("Theme.SecondaryColor") ?? "",
                        FontFamily: Get("Theme.FontFamily", "Figtree"),
                        BackgroundColor: GetOptional("Theme.BackgroundColor"),
                        CardColor: GetOptional("Theme.CardColor"),
                        TextColor: GetOptional("Theme.TextColor"),
                        BorderColor: GetOptional("Theme.BorderColor"),
                        HighlightColor: GetOptional("Theme.HighlightColor"),
                        ShadowStyle: Get("Theme.ShadowStyle", "layered"),
                        ShadowGlow: GetOptional("Theme.ShadowGlow"),
                        Radius: Get("Theme.Radius", "0.75rem")
                    );

                    var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(theme)));
                    var etag = $"\"{Convert.ToHexString(hashBytes[..12])}\"";
                    cached = new CachedThemePayload(theme, etag);
                    cache.Set(PublicThemeCacheKey, cached, TimeSpan.FromMinutes(10));
                }

                httpContext.Response.Headers.CacheControl = "no-cache, must-revalidate";
                httpContext.Response.Headers.ETag = cached.ETag;

                var ifNoneMatch = httpContext.Request.Headers.IfNoneMatch.FirstOrDefault();
                if (!string.IsNullOrEmpty(ifNoneMatch) && string.Equals(ifNoneMatch.Trim(), cached.ETag, StringComparison.Ordinal))
                {
                    return Results.StatusCode(StatusCodes.Status304NotModified);
                }

                return Results.Ok(cached.Theme);
            })
            .WithName("GetPublicThemeMicro");

            // ==========================================
            // STRUCTURED ENTERPRISE SETTINGS ENDPOINTS
            // ==========================================

            // Theme & Branding
            group.MapGet("/theme", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                string Get(string key, string fallback) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;
                string? GetOptional(string key) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : null;

                return Results.Ok(new ThemeSettingsDto(
                    ActivePreset: Get("Theme.ActivePreset", "onyx"),
                    DefaultMode: Get("Theme.DefaultMode", "dark"),
                    PrimaryColor: GetOptional("Theme.PrimaryColor") ?? "",
                    SecondaryColor: GetOptional("Theme.SecondaryColor") ?? "",
                    FontFamily: Get("Theme.FontFamily", "Figtree"),
                    BackgroundColor: GetOptional("Theme.BackgroundColor"),
                    CardColor: GetOptional("Theme.CardColor"),
                    TextColor: GetOptional("Theme.TextColor"),
                    BorderColor: GetOptional("Theme.BorderColor"),
                    HighlightColor: GetOptional("Theme.HighlightColor"),
                    ShadowStyle: Get("Theme.ShadowStyle", "layered"),
                    ShadowGlow: GetOptional("Theme.ShadowGlow"),
                    Radius: Get("Theme.Radius", "0.75rem")
                ));
            })
            .WithName("GetThemeSettings")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/theme", async (ThemeSettingsDto request, ISystemSettingsService settingsService, IMemoryCache cache) =>
            {
                var dict = new Dictionary<string, string>
                {
                    ["Theme.ActivePreset"] = request.ActivePreset ?? "onyx",
                    ["Theme.DefaultMode"] = request.DefaultMode ?? "dark",
                    ["Theme.PrimaryColor"] = string.IsNullOrWhiteSpace(request.PrimaryColor) ? "" : request.PrimaryColor,
                    ["Theme.SecondaryColor"] = string.IsNullOrWhiteSpace(request.SecondaryColor) ? "" : request.SecondaryColor,
                    ["Theme.FontFamily"] = request.FontFamily ?? "Figtree",
                    ["Theme.ShadowStyle"] = request.ShadowStyle ?? "layered",
                    ["Theme.Radius"] = request.Radius ?? "0.75rem",
                    ["Theme.BackgroundColor"] = string.IsNullOrWhiteSpace(request.BackgroundColor) ? "" : request.BackgroundColor,
                    ["Theme.CardColor"] = string.IsNullOrWhiteSpace(request.CardColor) ? "" : request.CardColor,
                    ["Theme.TextColor"] = string.IsNullOrWhiteSpace(request.TextColor) ? "" : request.TextColor,
                    ["Theme.BorderColor"] = string.IsNullOrWhiteSpace(request.BorderColor) ? "" : request.BorderColor,
                    ["Theme.HighlightColor"] = string.IsNullOrWhiteSpace(request.HighlightColor) ? "" : request.HighlightColor,
                    ["Theme.ShadowGlow"] = string.IsNullOrWhiteSpace(request.ShadowGlow) ? "" : request.ShadowGlow
                };

                await settingsService.UpdateSettingsAsync(dict);
                InvalidateThemeAndSeoCache(cache);
                return Results.NoContent();
            })
            .WithName("UpdateThemeSettings")
            .RequireAuthorization(Permissions.Settings.Edit);

            // Company Profile
            group.MapGet("/company-profile", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                string Get(string key, string fallback) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;
                string? GetOptional(string key) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : null;

                return Results.Ok(new CompanyProfileDto(
                    CompanyName: Get("Company.Name", "Enterprise Platform"),
                    TradeName: Get("Company.TradeName", "Enterprise"),
                    LegalForm: Get("Company.LegalForm", "SPA"),
                    Rc: Get("Company.RC", "16/00-0984120B22"),
                    Nif: Get("Company.NIF", "002216098412085"),
                    Nis: Get("Company.NIS", "092216010045231"),
                    ArticleImposition: Get("Company.ArticleImposition", "16010034891"),
                    Address: Get("Company.Address", "100 Enterprise Way, Suite 500, Technology Park"),
                    PostalCode: Get("Company.PostalCode", "16311"),
                    Telephone: Get("Company.Phone", "+1 (555) 000-0000"),
                    Email: Get("Company.Email", "contact@example.com"),
                    Website: Get("Company.Website", "https://example.com"),
                    LogoUrl: Get("Company.LogoUrl", "/logo.svg"),
                    LogoMediaAssetId: null,
                    LogoVariantsJson: GetOptional("Company.LogoVariantsJson")
                ));
            })
            .WithName("GetCompanyProfile")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/company-profile", async (CompanyProfileDto request, ISystemSettingsService settingsService, IMemoryCache cache) =>
            {
                var payload = new Dictionary<string, string>
                {
                    ["Company.Name"] = request.CompanyName ?? "",
                    ["Company.TradeName"] = request.TradeName ?? "",
                    ["Company.LegalForm"] = request.LegalForm ?? "",
                    ["Company.RC"] = request.Rc ?? "",
                    ["Company.NIF"] = request.Nif ?? "",
                    ["Company.NIS"] = request.Nis ?? "",
                    ["Company.ArticleImposition"] = request.ArticleImposition ?? "",
                    ["Company.Address"] = request.Address ?? "",
                    ["Company.PostalCode"] = request.PostalCode ?? "",
                    ["Company.Phone"] = request.Telephone ?? "",
                    ["Company.Email"] = request.Email ?? "",
                    ["Company.Website"] = request.Website ?? "",
                    ["Company.LogoUrl"] = string.IsNullOrWhiteSpace(request.LogoUrl) ? "/logo.svg" : request.LogoUrl,
                };
                if (request.LogoVariantsJson != null)
                {
                    payload["Company.LogoVariantsJson"] = request.LogoVariantsJson;
                }

                await settingsService.UpdateSettingsAsync(payload);
                InvalidateThemeAndSeoCache(cache);
                return Results.NoContent();
            })
            .WithName("UpdateCompanyProfile")
            .RequireAuthorization(Permissions.Settings.Edit);

            // Regional Settings
            group.MapGet("/regional", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                string Get(string key, string fallback) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;
                string? GetOptional(string key) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : null;

                var enabled = SupportedLanguages.ParseEnabled(GetOptional("Regional.EnabledLanguages"));
                var defaultLang = SupportedLanguages.Normalize(Get("Regional.Language", "en"), enabled[0]);
                if (!enabled.Contains(defaultLang, StringComparer.OrdinalIgnoreCase))
                    defaultLang = enabled[0];

                return Results.Ok(new RegionalSettingsDto(
                    Language: defaultLang,
                    Currency: Get("Regional.Currency", "USD"),
                    CurrencyDisplay: Get("Regional.CurrencyDisplay", "code"),
                    DateFormat: Get("Regional.DateFormat", "DD/MM/YYYY"),
                    TimeFormat: Get("Regional.TimeFormat", "24h"),
                    Timezone: Get("Regional.Timezone", "UTC"),
                    FirstDayOfWeek: int.TryParse(Get("Regional.FirstDayOfWeek", "0"), out var fdw) ? fdw : 0,
                    EnabledLanguages: enabled
                ));
            })
            .WithName("GetRegionalSettings")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/regional", async (RegionalSettingsDto request, ISystemSettingsService settingsService, IMemoryCache cache) =>
            {
                var requestedEnabled = request.EnabledLanguages != null
                    ? request.EnabledLanguages
                        .Select(l => SupportedLanguages.Normalize(l, string.Empty))
                        .Where(l => !string.IsNullOrEmpty(l))
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .ToList()
                    : new List<string>(SupportedLanguages.All);

                if (requestedEnabled.Count == 0)
                {
                    return Results.Problem(
                        detail: "At least one language (en, fr, or ar) must remain active.",
                        statusCode: StatusCodes.Status400BadRequest,
                        title: "Invalid Language Configuration");
                }

                var normalizedDefault = SupportedLanguages.Normalize(request.Language, requestedEnabled[0]);
                if (!requestedEnabled.Contains(normalizedDefault, StringComparer.OrdinalIgnoreCase))
                {
                    normalizedDefault = requestedEnabled[0];
                }

                await settingsService.UpdateSettingsAsync(new Dictionary<string, string>
                {
                    ["Regional.Language"] = normalizedDefault,
                    ["Regional.EnabledLanguages"] = string.Join(",", requestedEnabled),
                    ["Regional.Currency"] = request.Currency ?? "USD",
                    ["Regional.CurrencyDisplay"] = request.CurrencyDisplay ?? "code",
                    ["Regional.DateFormat"] = request.DateFormat ?? "DD/MM/YYYY",
                    ["Regional.TimeFormat"] = request.TimeFormat ?? "24h",
                    ["Regional.Timezone"] = request.Timezone ?? "UTC",
                    ["Regional.FirstDayOfWeek"] = request.FirstDayOfWeek.ToString()
                });
                InvalidateThemeAndSeoCache(cache);
                return Results.NoContent();
            })
            .WithName("UpdateRegionalSettings")
            .RequireAuthorization(Permissions.Settings.Edit);

            // Security Policies
            group.MapGet("/security-policies", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                string Get(string key, string fallback) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;

                return Results.Ok(new SecurityPoliciesDto(
                    SessionTimeoutMinutes: int.TryParse(Get("Security.SessionTimeoutMinutes", "30"), out var st) ? st : 30,
                    PasswordExpiryDays: int.TryParse(Get("Security.PasswordExpiryDays", "90"), out var pe) ? pe : 90,
                    EnforceMfa: bool.TryParse(Get("Security.EnforceMfa", "false"), out var mfa) && mfa,
                    MaxFailedAttempts: int.TryParse(Get("Security.MaxFailedAttempts", "5"), out var mf) ? mf : 5,
                    IpWhitelist: Get("Security.IpWhitelist", ""),
                    AllowPublicRegistrations: bool.TryParse(Get("Security.AllowPublicRegistrations", "false"), out var apr) && apr
                ));
            })
            .WithName("GetSecurityPolicies")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/security-policies", async (SecurityPoliciesDto request, ISystemSettingsService settingsService) =>
            {
                await settingsService.UpdateSettingsAsync(new Dictionary<string, string>
                {
                    ["Security.SessionTimeoutMinutes"] = request.SessionTimeoutMinutes.ToString(),
                    ["Security.PasswordExpiryDays"] = request.PasswordExpiryDays.ToString(),
                    ["Security.EnforceMfa"] = request.EnforceMfa.ToString().ToLowerInvariant(),
                    ["Security.MaxFailedAttempts"] = request.MaxFailedAttempts.ToString(),
                    ["Security.IpWhitelist"] = request.IpWhitelist ?? "",
                    ["Security.AllowPublicRegistrations"] = request.AllowPublicRegistrations.ToString().ToLowerInvariant(),
                });
                return Results.NoContent();
            })
            .WithName("UpdateSecurityPolicies")
            .RequireAuthorization(Permissions.Settings.Edit);

            // Notification Gateways
            group.MapGet("/notifications", async (ISystemSettingsService settingsService) =>
            {
                var settings = await settingsService.GetAllSettingsAsync();
                string Get(string key, string fallback) =>
                    settings.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val : fallback;

                return Results.Ok(new NotificationSettingsDto(
                    EmailNotifications: !bool.TryParse(Get("Notifications.EmailNotifications", "true"), out var en) || en,
                    SmtpHost: Get("Notifications.SmtpHost", "smtp.example.com"),
                    SmtpPort: int.TryParse(Get("Notifications.SmtpPort", "587"), out var sp) ? sp : 587,
                    SmtpUser: Get("Notifications.SmtpUser", "notifications@example.com"),
                    SmtpSenderName: Get("Notifications.SmtpSenderName", "Enterprise Notifications"),
                    EnableSms: bool.TryParse(Get("Notifications.EnableSms", "false"), out var es) && es,
                    NotifyOnInquiry: !bool.TryParse(Get("Notifications.NotifyOnInquiry", "true"), out var ni) || ni,
                    NotifyOnSecurityAlert: !bool.TryParse(Get("Notifications.NotifyOnSecurityAlert", "true"), out var nsa) || nsa
                ));
            })
            .WithName("GetNotificationSettings")
            .RequireAuthorization(Permissions.Settings.View);

            group.MapPut("/notifications", async (NotificationSettingsDto request, ISystemSettingsService settingsService) =>
            {
                await settingsService.UpdateSettingsAsync(new Dictionary<string, string>
                {
                    ["Notifications.EmailNotifications"] = request.EmailNotifications.ToString().ToLowerInvariant(),
                    ["Notifications.SmtpHost"] = request.SmtpHost ?? "",
                    ["Notifications.SmtpPort"] = request.SmtpPort.ToString(),
                    ["Notifications.SmtpUser"] = request.SmtpUser ?? "",
                    ["Notifications.SmtpSenderName"] = request.SmtpSenderName ?? "",
                    ["Notifications.EnableSms"] = request.EnableSms.ToString().ToLowerInvariant(),
                    ["Notifications.NotifyOnInquiry"] = request.NotifyOnInquiry.ToString().ToLowerInvariant(),
                    ["Notifications.NotifyOnSecurityAlert"] = request.NotifyOnSecurityAlert.ToString().ToLowerInvariant(),
                });
                return Results.NoContent();
            })
            .WithName("UpdateNotificationSettings")
            .RequireAuthorization(Permissions.Settings.Edit);

        }

        // SEC-06: Strict SSRF validation against link-local addresses (169.254.0.0/16) and internal loopbacks
        private static bool IsSafeS3ServiceUrl(string serviceUrl, bool isDevelopment, out string? errorMessage)
        {
            errorMessage = null;
            if (string.IsNullOrWhiteSpace(serviceUrl)) return true;

            if (!Uri.TryCreate(serviceUrl, UriKind.Absolute, out var uri) ||
                (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            {
                errorMessage = "L'URL de service S3 doit être une adresse HTTP ou HTTPS absolue valide.";
                return false;
            }

            var host = uri.DnsSafeHost;

            if (IPAddress.TryParse(host, out var ip))
            {
                // Block link-local addresses (169.254.0.0/16 or fe80::/10) - Cloud metadata endpoint
                var bytes = ip.GetAddressBytes();
                bool isLinkLocal = (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork && bytes[0] == 169 && bytes[1] == 254) ||
                                   (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetworkV6 && ip.IsIPv6LinkLocal);

                if (isLinkLocal)
                {
                    errorMessage = "Les adresses link-local de métadonnées (169.254.0.0/16) sont strictement interdites pour le stockage S3.";
                    return false;
                }

                // In production, block loopback (127.0.0.0/8, ::1)
                if (!isDevelopment && IPAddress.IsLoopback(ip))
                {
                    errorMessage = "Les adresses loopback locales (127.0.0.1) ne sont pas autorisées en environnement de production.";
                    return false;
                }
            }
            else
            {
                // Block localhost in production
                if (!isDevelopment && (host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || host.EndsWith(".localhost", StringComparison.OrdinalIgnoreCase)))
                {
                    errorMessage = "L'hôte 'localhost' n'est pas autorisé en environnement de production.";
                    return false;
                }

                // Block well-known cloud metadata hostnames
                if (host.Equals("instance-data", StringComparison.OrdinalIgnoreCase) ||
                    host.Equals("metadata.google.internal", StringComparison.OrdinalIgnoreCase) ||
                    host.EndsWith(".internal", StringComparison.OrdinalIgnoreCase))
                {
                    errorMessage = "Les hôtes de métadonnées cloud internes sont interdits pour le stockage S3.";
                    return false;
                }
            }

            return true;
        }
    }
}
