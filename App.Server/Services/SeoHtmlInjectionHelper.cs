using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Caching.Memory;
using App.Application.DTOs.Catalog;
using App.Application.DTOs.Settings;
using App.Application.Interfaces.Catalog;
using App.Application.Interfaces.Settings;
using App.Infrastructure.Services.Catalog;

namespace App.Server.Services
{
    public static class SeoHtmlInjectionHelper
    {
        public const string SeoSettingsCacheKey = "seo_html_site_settings_v1";

        public static void InvalidateCache(IMemoryCache cache)
        {
            cache.Remove(SeoSettingsCacheKey);
        }

        public static async Task<IResult> HandleSpaFallbackAsync(
            HttpContext httpContext,
            IWebHostEnvironment env,
            ISystemSettingsService settingsService,
            ICatalogItemService catalogService,
            IMemoryCache cache,
            CancellationToken ct)
        {
            var rawPath = httpContext.Request.Path.Value ?? "/";
            var path = rawPath.Length > 1 ? rawPath.TrimEnd('/') : "/";

            // Do not hijack missing static asset or API paths with SPA HTML
            if (path.StartsWith("/api/", StringComparison.OrdinalIgnoreCase) ||
                path.StartsWith("/hubs/", StringComparison.OrdinalIgnoreCase))
            {
                return Results.NotFound();
            }

            // 1. Legacy route canonical 301 redirects
            if (path.Equals("/residences", StringComparison.OrdinalIgnoreCase))
            {
                return Results.Redirect("/catalog", permanent: true);
            }

            if (path.StartsWith("/catalog/", StringComparison.OrdinalIgnoreCase) ||
                path.StartsWith("/residences/", StringComparison.OrdinalIgnoreCase))
            {
                var segment = path.StartsWith("/catalog/", StringComparison.OrdinalIgnoreCase)
                    ? path["/catalog/".Length..]
                    : path["/residences/".Length..];

                if (Guid.TryParse(segment, out var itemId))
                {
                    var guidItem = await catalogService.GetProjectDetailsAsync(itemId, ct);
                    if (guidItem != null && !string.IsNullOrWhiteSpace(guidItem.Slug))
                    {
                        var safeSlug = CatalogItemService.GenerateSlug(guidItem.Slug);
                        if (!string.IsNullOrEmpty(safeSlug))
                        {
                            return Results.Redirect($"/catalog/{safeSlug}", permanent: true);
                        }
                    }
                }
                else if (path.StartsWith("/residences/", StringComparison.OrdinalIgnoreCase))
                {
                    var safeSlug = CatalogItemService.GenerateSlug(segment);
                    if (!string.IsNullOrEmpty(safeSlug))
                    {
                        return Results.Redirect($"/catalog/{safeSlug}", permanent: true);
                    }
                }
            }

            var htmlTemplate = await GetIndexHtmlAsync(env, ct);
            if (string.IsNullOrEmpty(htmlTemplate))
            {
                return Results.NotFound();
            }

            var settings = await GetCachedSettingsAsync(settingsService, cache);
            var enabledLanguages = SupportedLanguages.ParseEnabled(GetSetting(settings, "Regional.EnabledLanguages"));
            var activeLang = ResolveActiveLanguage(httpContext, settings, enabledLanguages);
            var defaultMode = GetSetting(settings, "Theme.DefaultMode") ?? "dark";
            var baseUrl = ResolveBaseUrl(httpContext, settings);
            var brandName = FirstNonEmpty(
                GetLocalizedSetting(settings, "Company.TradeName", activeLang),
                GetLocalizedSetting(settings, "Company.Name", activeLang),
                "Enterprise Platform");

            var routeMeta = await ResolveRouteMetaAsync(path, baseUrl, brandName, activeLang, defaultMode, settings, catalogService, ct);

            var renderedHtml = InjectHeadMetadata(htmlTemplate, routeMeta, baseUrl, brandName, activeLang, defaultMode, enabledLanguages, settings);
            httpContext.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
            if (routeMeta.IsNotFound)
            {
                httpContext.Response.StatusCode = StatusCodes.Status404NotFound;
            }
            return Results.Content(renderedHtml, "text/html; charset=utf-8");
        }

        private static string ResolveBaseUrl(HttpContext ctx, Dictionary<string, string> s)
        {
            var configured = FirstNonEmpty(GetSetting(s, "seoBaseUrl"), GetSetting(s, "Company.Website"));
            if (!string.IsNullOrWhiteSpace(configured) &&
                Uri.TryCreate(configured, UriKind.Absolute, out var uri) &&
                (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
            {
                return configured.TrimEnd('/');
            }

            return $"{ctx.Request.Scheme}://{ctx.Request.Host}".TrimEnd('/');
        }

        private static async Task<string?> GetIndexHtmlAsync(IWebHostEnvironment env, CancellationToken ct)
        {
            var fileInfo = env.WebRootFileProvider.GetFileInfo("index.html");
            if (fileInfo.Exists)
            {
                await using var stream = fileInfo.CreateReadStream();
                using var reader = new StreamReader(stream);
                return await reader.ReadToEndAsync(ct);
            }

            var diskPath = Path.Combine(env.ContentRootPath, "wwwroot", "index.html");
            if (File.Exists(diskPath))
            {
                return await File.ReadAllTextAsync(diskPath, ct);
            }

            return null;
        }

        private static async Task<Dictionary<string, string>> GetCachedSettingsAsync(
            ISystemSettingsService settingsService,
            IMemoryCache cache)
        {
            if (cache.TryGetValue(SeoSettingsCacheKey, out Dictionary<string, string>? cached) && cached != null)
            {
                return cached;
            }

            var fresh = await settingsService.GetAllSettingsAsync();
            cache.Set(SeoSettingsCacheKey, fresh, TimeSpan.FromSeconds(60));
            return fresh;
        }

        private static string ResolveActiveLanguage(HttpContext ctx, Dictionary<string, string> s, List<string> enabledLanguages)
        {
            var defaultLang = SupportedLanguages.Normalize(GetSetting(s, "Regional.Language"), enabledLanguages[0]);
            if (!enabledLanguages.Contains(defaultLang, StringComparer.OrdinalIgnoreCase))
                defaultLang = enabledLanguages[0];

            var candidate = ctx.Request.Query["lang"].FirstOrDefault();
            if (string.IsNullOrWhiteSpace(candidate))
                candidate = ctx.Request.Headers["X-App-Language"].FirstOrDefault();
            if (string.IsNullOrWhiteSpace(candidate))
                return defaultLang;

            var normalized = SupportedLanguages.Normalize(candidate, defaultLang);
            return enabledLanguages.Contains(normalized, StringComparer.OrdinalIgnoreCase) ? normalized : defaultLang;
        }

        private static string? GetLocalizedSetting(Dictionary<string, string> s, string key, string activeLang)
            => FirstNonEmptyOrNull(GetSetting(s, $"{key}::{activeLang}"), GetSetting(s, key));

        private static string? FirstNonEmptyOrNull(params string?[] values)
            => values.FirstOrDefault(v => !string.IsNullOrWhiteSpace(v))?.Trim();

        private static string ResolveLogoUrl(Dictionary<string, string> s, string activeLang, string themeMode)
        {
            var rawJson = GetSetting(s, "Company.LogoVariantsJson");
            var normalizedMode = string.Equals(themeMode, "light", StringComparison.OrdinalIgnoreCase) ? "light" : "dark";
            var fallbackMode = normalizedMode == "light" ? "dark" : "light";
            var defaultLang = SupportedLanguages.Normalize(GetSetting(s, "Regional.Language"), "en");

            if (!string.IsNullOrWhiteSpace(rawJson))
            {
                try
                {
                    using var doc = JsonDocument.Parse(rawJson);
                    var root = doc.RootElement;
                    if (root.ValueKind == JsonValueKind.Object)
                    {
                        foreach (var langKey in new[] { activeLang, defaultLang, "default" })
                        {
                            if (root.TryGetProperty(langKey, out var langObj) && langObj.ValueKind == JsonValueKind.Object)
                            {
                                if (langObj.TryGetProperty(normalizedMode, out var mProp) && mProp.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(mProp.GetString()))
                                    return mProp.GetString()!.Trim();
                                if (langObj.TryGetProperty(fallbackMode, out var fProp) && fProp.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(fProp.GetString()))
                                    return fProp.GetString()!.Trim();
                            }
                        }
                    }
                }
                catch
                {
                    // Fallback gracefully
                }
            }

            return FirstNonEmpty(GetSetting(s, "Company.LogoUrl"), normalizedMode == "light" ? "/logo-light.svg" : "/logo.svg");
        }

        private static async Task<RouteSeoMeta> ResolveRouteMetaAsync(
            string path,
            string baseUrl,
            string brandName,
            string activeLang,
            string defaultMode,
            Dictionary<string, string> s,
            ICatalogItemService catalogService,
            CancellationToken ct)
        {
            var globalKeywords = ParseCsv(GetLocalizedSetting(s, "seoGlobalKeywords", activeLang));
            var defaultLogo = ResolveLogoUrl(s, activeLang, defaultMode);

            if (path == "/")
            {
                return new RouteSeoMeta(
                    Title: FirstNonEmpty(GetLocalizedSetting(s, "seoTitleHome", activeLang), $"{brandName} — Platform & Showcase"),
                    Description: FirstNonEmpty(GetLocalizedSetting(s, "seoDescHome", activeLang), GetLocalizedSetting(s, "Home.HeroSubtitle", activeLang), $"{brandName} enterprise showcase and modular catalog platform."),
                    CanonicalPath: "/",
                    OgImage: defaultLogo,
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            if (path.Equals("/catalog", StringComparison.OrdinalIgnoreCase))
            {
                return new RouteSeoMeta(
                    Title: FirstNonEmpty(GetLocalizedSetting(s, "seoTitleCatalog", activeLang), GetLocalizedSetting(s, "seoTitleResidences", activeLang), $"Catalog & Solutions | {brandName}"),
                    Description: FirstNonEmpty(GetLocalizedSetting(s, "seoDescCatalog", activeLang), GetLocalizedSetting(s, "seoDescResidences", activeLang), $"Explore solutions, offerings, and configurable items from {brandName}."),
                    CanonicalPath: "/catalog",
                    OgImage: defaultLogo,
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            if (path.StartsWith("/catalog/", StringComparison.OrdinalIgnoreCase))
            {
                var slugOrId = path["/catalog/".Length..];
                var item = Guid.TryParse(slugOrId, out var pid)
                    ? await catalogService.GetProjectDetailsAsync(pid, ct, activeLang)
                    : await catalogService.GetProjectBySlugAsync(slugOrId, ct, activeLang);

                if (item != null)
                {
                    var canonicalSlug = !string.IsNullOrWhiteSpace(item.Slug) ? item.Slug : item.Id.ToString();
                    var itemKeywords = (item.SeoKeywords ?? Array.Empty<string>()).Concat(globalKeywords).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                    var desc = FirstNonEmpty(item.SeoDescription, item.ShortDescription, $"Discover {item.Name} in {item.Location} by {brandName}.");
                    return new RouteSeoMeta(
                        Title: $"{item.Name} — {item.Location} | {brandName}",
                        Description: desc,
                        CanonicalPath: $"/catalog/{canonicalSlug}",
                        OgImage: FirstNonEmpty(item.HeroImageUrl, defaultLogo),
                        Keywords: itemKeywords,
                        NoIndex: false,
                        CatalogItem: item
                    );
                }

                return new RouteSeoMeta(
                    Title: $"Item Not Found (404) | {brandName}",
                    Description: "The requested catalog solution could not be located.",
                    CanonicalPath: path,
                    OgImage: defaultLogo,
                    Keywords: Array.Empty<string>(),
                    NoIndex: true,
                    IsNotFound: true
                );
            }

            if (path.Equals("/about", StringComparison.OrdinalIgnoreCase))
            {
                return new RouteSeoMeta(
                    Title: FirstNonEmpty(GetLocalizedSetting(s, "seoTitleAbout", activeLang), GetLocalizedSetting(s, "About.SeoTitle", activeLang), $"About Us | {brandName}"),
                    Description: FirstNonEmpty(GetLocalizedSetting(s, "seoDescAbout", activeLang), GetLocalizedSetting(s, "About.SeoDescription", activeLang), $"Learn about {brandName}, our methodology, capabilities, and enterprise principles."),
                    CanonicalPath: "/about",
                    OgImage: FirstNonEmpty(GetSetting(s, "Home.AboutImageUrl"), defaultLogo),
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            if (path.Equals("/actualites", StringComparison.OrdinalIgnoreCase) || path.StartsWith("/actualites/", StringComparison.OrdinalIgnoreCase))
            {
                if (path.StartsWith("/actualites/", StringComparison.OrdinalIgnoreCase))
                {
                    var articleSlug = path["/actualites/".Length..];
                    var matchedArticle = TryFindArticleBySlug(s, articleSlug, activeLang);
                    if (matchedArticle != null)
                    {
                        return new RouteSeoMeta(
                            Title: $"{matchedArticle.Title} | {brandName}",
                            Description: FirstNonEmpty(matchedArticle.Summary, matchedArticle.Title),
                            CanonicalPath: $"/actualites/{matchedArticle.Slug}",
                            OgImage: FirstNonEmpty(matchedArticle.ImageUrl, defaultLogo),
                            Keywords: globalKeywords,
                            NoIndex: false,
                            OgType: "article"
                        );
                    }
                }

                return new RouteSeoMeta(
                    Title: FirstNonEmpty(GetLocalizedSetting(s, "seoTitleActualites", activeLang), $"Updates & News | {brandName}"),
                    Description: FirstNonEmpty(GetLocalizedSetting(s, "seoDescActualites", activeLang), $"Latest news, product updates, and official announcements from {brandName}."),
                    CanonicalPath: "/actualites",
                    OgImage: defaultLogo,
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            if (path.Equals("/contact", StringComparison.OrdinalIgnoreCase))
            {
                return new RouteSeoMeta(
                    Title: FirstNonEmpty(GetLocalizedSetting(s, "seoTitleContact", activeLang), $"Contact & Advisory | {brandName}"),
                    Description: FirstNonEmpty(GetLocalizedSetting(s, "seoDescContact", activeLang), $"Contact {brandName} for demonstrations, inquiries, and dedicated enterprise support."),
                    CanonicalPath: "/contact",
                    OgImage: defaultLogo,
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            if (path.Equals("/mentions-legales", StringComparison.OrdinalIgnoreCase) || path.Equals("/legal", StringComparison.OrdinalIgnoreCase))
            {
                return new RouteSeoMeta(
                    Title: $"Legal Notice & Corporate Profile | {brandName}",
                    Description: $"Official corporate registration and legal disclosures for {brandName}.",
                    CanonicalPath: "/mentions-legales",
                    OgImage: defaultLogo,
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            if (path.Equals("/politique-de-confidentialite", StringComparison.OrdinalIgnoreCase) || path.Equals("/privacy", StringComparison.OrdinalIgnoreCase))
            {
                return new RouteSeoMeta(
                    Title: $"Privacy Policy & Data Protection | {brandName}",
                    Description: $"Data protection, privacy rights, and security commitments at {brandName}.",
                    CanonicalPath: "/politique-de-confidentialite",
                    OgImage: defaultLogo,
                    Keywords: globalKeywords,
                    NoIndex: false
                );
            }

            return new RouteSeoMeta(
                Title: $"{brandName} — Portal & Administration",
                Description: $"Authorized access portal for {brandName}.",
                CanonicalPath: path,
                OgImage: defaultLogo,
                Keywords: Array.Empty<string>(),
                NoIndex: true
            );
        }

        private static string InjectHeadMetadata(
            string html,
            RouteSeoMeta meta,
            string baseUrl,
            string brandName,
            string activeLang,
            string defaultMode,
            IReadOnlyList<string> enabledLanguages,
            Dictionary<string, string> s)
        {
            var canonicalUrl = $"{baseUrl}{meta.CanonicalPath}";
            var ogImageUrl = meta.OgImage.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                ? meta.OgImage
                : $"{baseUrl}{(meta.OgImage.StartsWith("/") ? meta.OgImage : "/" + meta.OgImage)}";

            var dir = string.Equals(activeLang, "ar", StringComparison.OrdinalIgnoreCase) ? "rtl" : "ltr";
            html = Regex.Replace(
                html,
                "<html[^>]*>",
                $"<html lang=\"{WebUtility.HtmlEncode(activeLang)}\" dir=\"{dir}\">",
                RegexOptions.IgnoreCase);

            var encTitle = WebUtility.HtmlEncode(meta.Title);
            var encDesc = WebUtility.HtmlEncode(meta.Description);
            var encCanonical = WebUtility.HtmlEncode(canonicalUrl);
            var encOgImage = WebUtility.HtmlEncode(ogImageUrl);
            var encBrand = WebUtility.HtmlEncode(brandName);
            var robots = meta.NoIndex
                ? "noindex, nofollow"
                : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

            html = Regex.Replace(html, "<title[^>]*>.*?</title>", $"<title>{encTitle}</title>", RegexOptions.Singleline | RegexOptions.IgnoreCase);
            html = ReplaceMetaContent(html, "name", "description", encDesc);
            html = ReplaceMetaContent(html, "name", "robots", robots);
            html = ReplaceMetaContent(html, "name", "author", encBrand);
            if (meta.Keywords.Count > 0)
            {
                html = ReplaceMetaContent(html, "name", "keywords", WebUtility.HtmlEncode(string.Join(", ", meta.Keywords)));
            }

            html = ReplaceMetaContent(html, "property", "og:site_name", encBrand);
            html = ReplaceMetaContent(html, "property", "og:type", WebUtility.HtmlEncode(meta.OgType));
            html = ReplaceMetaContent(html, "property", "og:url", encCanonical);
            html = ReplaceMetaContent(html, "property", "og:title", encTitle);
            html = ReplaceMetaContent(html, "property", "og:description", encDesc);
            html = ReplaceMetaContent(html, "property", "og:image", encOgImage);
            html = ReplaceMetaContent(html, "name", "twitter:title", encTitle);
            html = ReplaceMetaContent(html, "name", "twitter:description", encDesc);
            html = ReplaceMetaContent(html, "name", "twitter:image", encOgImage);

            var headAdditions = new List<string>
            {
                $"<link data-ssr-seo=\"true\" rel=\"canonical\" href=\"{encCanonical}\" />",
                $"<link data-ssr-seo=\"true\" rel=\"alternate\" hreflang=\"x-default\" href=\"{encCanonical}\" />"
            };

            foreach (var code in enabledLanguages)
            {
                var altHref = WebUtility.HtmlEncode($"{canonicalUrl}{(canonicalUrl.Contains('?') ? "&" : "?")}lang={code}");
                headAdditions.Add($"<link data-ssr-seo=\"true\" rel=\"alternate\" hreflang=\"{WebUtility.HtmlEncode(code)}\" href=\"{altHref}\" />");
            }

            var gscToken = GetSetting(s, "seoGoogleVerification");
            if (!string.IsNullOrWhiteSpace(gscToken) && !html.Contains("google-site-verification", StringComparison.OrdinalIgnoreCase))
            {
                headAdditions.Add($"<meta data-ssr-seo=\"true\" name=\"google-site-verification\" content=\"{WebUtility.HtmlEncode(gscToken)}\" />");
            }

            if (!meta.NoIndex)
            {
                var orgJson = SafeJsonSerialize(BuildOrganizationSchema(baseUrl, brandName, activeLang, defaultMode, s, meta.Keywords));
                headAdditions.Add($"<script data-ssr-seo=\"true\" type=\"application/ld+json\">{orgJson}</script>");

                if (meta.CatalogItem != null)
                {
                    var productJson = SafeJsonSerialize(BuildCatalogItemSchema(baseUrl, brandName, s, meta.CatalogItem));
                    headAdditions.Add($"<script data-ssr-seo=\"true\" type=\"application/ld+json\">{productJson}</script>");
                }
            }

            html = html.Replace("</head>", $"    {string.Join("\n    ", headAdditions)}\n</head>", StringComparison.OrdinalIgnoreCase);
            return html;
        }

        private static string SafeJsonSerialize(object payload)
        {
            return JsonSerializer.Serialize(payload).Replace("</", "<\\/", StringComparison.Ordinal);
        }

        private static Dictionary<string, object> BuildOrganizationSchema(
            string baseUrl,
            string brandName,
            string activeLang,
            string defaultMode,
            Dictionary<string, string> s,
            IReadOnlyList<string> keywords)
        {
            var aliases = ParseCsv(GetSetting(s, "seoBrandAliases"));
            var focusRegions = ParseCsv(GetSetting(s, "seoFocusNeighborhoods"));
            var sameAs = new[]
            {
                GetSetting(s, "Company.Facebook"),
                GetSetting(s, "Company.Instagram"),
                GetSetting(s, "Company.LinkedIn"),
                GetSetting(s, "Company.TikTok")
            }.Where(v => !string.IsNullOrWhiteSpace(v) && !v.Contains("example.com", StringComparison.OrdinalIgnoreCase))
             .Distinct(StringComparer.OrdinalIgnoreCase)
             .ToArray();

            var logoPath = ResolveLogoUrl(s, activeLang, defaultMode);
            var logoUrl = logoPath.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                ? logoPath
                : $"{baseUrl}{(logoPath.StartsWith("/") ? logoPath : "/" + logoPath)}";

            var org = new Dictionary<string, object>
            {
                ["@context"] = "https://schema.org",
                ["@type"] = "Organization",
                ["@id"] = $"{baseUrl}/#organization",
                ["name"] = brandName,
                ["url"] = baseUrl,
                ["logo"] = logoUrl,
                ["telephone"] = FirstNonEmpty(GetSetting(s, "Company.Phone"), "+1 (555) 000-0000"),
                ["email"] = FirstNonEmpty(GetSetting(s, "Company.Email"), "contact@example.com")
            };

            var addr = GetLocalizedSetting(s, "Company.Address", activeLang);
            if (!string.IsNullOrWhiteSpace(addr))
            {
                org["address"] = new Dictionary<string, string>
                {
                    ["@type"] = "PostalAddress",
                    ["streetAddress"] = addr,
                    ["postalCode"] = FirstNonEmpty(GetSetting(s, "Company.PostalCode"), "")
                };
            }

            if (aliases.Count > 0) org["alternateName"] = aliases;
            if (focusRegions.Count > 0)
            {
                org["areaServed"] = focusRegions.Select(r => new Dictionary<string, string>
                {
                    ["@type"] = "AdministrativeArea",
                    ["name"] = r
                }).ToArray();
            }
            if (keywords.Count > 0) org["knowsAbout"] = keywords;
            if (sameAs.Length > 0) org["sameAs"] = sameAs;

            return org;
        }

        private static Dictionary<string, object> BuildCatalogItemSchema(
            string baseUrl,
            string brandName,
            Dictionary<string, string> s,
            CatalogItemDisplayDto item)
        {
            var currency = FirstNonEmpty(GetSetting(s, "Regional.Currency"), "USD");
            var canonicalSlug = !string.IsNullOrWhiteSpace(item.Slug) ? item.Slug : item.Id.ToString();
            var itemUrl = $"{baseUrl}/catalog/{canonicalSlug}";

            var pricedVariants = item.Units.Where(u => u.Price.HasValue && u.Price.Value > 0).ToList();
            var schema = new Dictionary<string, object>
            {
                ["@context"] = "https://schema.org",
                ["@type"] = "Product",
                ["@id"] = itemUrl,
                ["name"] = item.Name,
                ["description"] = FirstNonEmpty(item.SeoDescription, item.ShortDescription, item.Name),
                ["category"] = FirstNonEmpty(item.Location, "Solutions"),
                ["brand"] = new Dictionary<string, string>
                {
                    ["@type"] = "Brand",
                    ["name"] = brandName
                }
            };

            if (!string.IsNullOrWhiteSpace(item.HeroImageUrl))
            {
                schema["image"] = item.HeroImageUrl.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                    ? item.HeroImageUrl
                    : $"{baseUrl}{item.HeroImageUrl}";
            }

            if (pricedVariants.Count > 0)
            {
                schema["offers"] = new Dictionary<string, object>
                {
                    ["@type"] = "AggregateOffer",
                    ["priceCurrency"] = currency,
                    ["lowPrice"] = pricedVariants.Min(v => v.Price!.Value),
                    ["highPrice"] = pricedVariants.Max(v => v.Price!.Value),
                    ["offerCount"] = pricedVariants.Count,
                    ["url"] = itemUrl
                };
            }

            return schema;
        }

        private static ArticleMetaMatch? TryFindArticleBySlug(Dictionary<string, string> s, string slug, string activeLang)
        {
            var rawJson = GetSetting(s, "News.ArticlesJson");
            if (string.IsNullOrWhiteSpace(rawJson)) return null;

            try
            {
                using var doc = JsonDocument.Parse(rawJson);
                if (doc.RootElement.ValueKind != JsonValueKind.Array) return null;

                foreach (var el in doc.RootElement.EnumerateArray())
                {
                    var id = el.TryGetProperty("id", out var idProp) ? idProp.GetString() ?? "" : "";
                    var title = el.TryGetProperty("title", out var tProp) ? tProp.GetString() ?? "" : "";
                    var localizedTitle = title;
                    var localizedSummary = el.TryGetProperty("summary", out var sProp) ? sProp.GetString() ?? "" : "";
                    if (el.TryGetProperty("translations", out var trRoot) &&
                        trRoot.ValueKind == JsonValueKind.Object &&
                        trRoot.TryGetProperty(activeLang, out var langObj) &&
                        langObj.ValueKind == JsonValueKind.Object)
                    {
                        if (langObj.TryGetProperty("title", out var lt) && !string.IsNullOrWhiteSpace(lt.GetString()))
                            localizedTitle = lt.GetString()!;
                        if (langObj.TryGetProperty("summary", out var ls) && !string.IsNullOrWhiteSpace(ls.GetString()))
                            localizedSummary = ls.GetString()!;
                    }

                    var generatedSlug = CatalogItemService.GenerateSlug(title);
                    var localizedSlug = CatalogItemService.GenerateSlug(localizedTitle);
                    if (string.Equals(id, slug, StringComparison.OrdinalIgnoreCase) ||
                        (!string.IsNullOrEmpty(generatedSlug) && string.Equals(generatedSlug, slug, StringComparison.OrdinalIgnoreCase)) ||
                        (!string.IsNullOrEmpty(localizedSlug) && string.Equals(localizedSlug, slug, StringComparison.OrdinalIgnoreCase)))
                    {
                        var imageUrl = el.TryGetProperty("imageUrl", out var iProp) ? iProp.GetString() : null;
                        return new ArticleMetaMatch(
                            !string.IsNullOrEmpty(generatedSlug) ? generatedSlug : id,
                            localizedTitle,
                            localizedSummary,
                            imageUrl);
                    }
                }
            }
            catch
            {
                // Ignore malformed JSON gracefully
            }

            return null;
        }

        private static string ReplaceMetaContent(string html, string attrName, string attrValue, string encodedContent)
        {
            var pattern = $"<meta\\s+(?:data-(?:rh|ssr-seo)=[\"']true[\"']\\s+)?{attrName}=[\"']{Regex.Escape(attrValue)}[\"']\\s+content=[\"'][^\"']*[\"']\\s*/?>";
            var replacement = $"<meta data-ssr-seo=\"true\" {attrName}=\"{attrValue}\" content=\"{encodedContent}\" />";
            return Regex.Replace(html, pattern, replacement, RegexOptions.IgnoreCase);
        }

        private static string? GetSetting(Dictionary<string, string> s, string key)
            => s.TryGetValue(key, out var val) && !string.IsNullOrWhiteSpace(val) ? val.Trim() : null;

        private static string FirstNonEmpty(params string?[] values)
            => values.FirstOrDefault(v => !string.IsNullOrWhiteSpace(v))?.Trim() ?? string.Empty;

        private static List<string> ParseCsv(string? raw)
            => string.IsNullOrWhiteSpace(raw)
                ? new List<string>()
                : raw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                     .Distinct(StringComparer.OrdinalIgnoreCase)
                     .ToList();

        private sealed record ArticleMetaMatch(string Slug, string Title, string Summary, string? ImageUrl);

        private sealed record RouteSeoMeta(
            string Title,
            string Description,
            string CanonicalPath,
            string OgImage,
            IReadOnlyList<string> Keywords,
            bool NoIndex,
            CatalogItemDisplayDto? CatalogItem = null,
            string OgType = "website",
            bool IsNotFound = false);
    }
}
