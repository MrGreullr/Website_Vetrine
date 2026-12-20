using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Caching.Memory;
using System;
using System.Threading;
using App.Application.Interfaces.Catalog;
using App.Application.Interfaces.Settings;
using App.Server.Services;

namespace App.Server.Bootstraps;

public static class SpaBootstrap
{
    public static void UseSpaStaticRouting(this WebApplication app)
    {
        app.UseStaticFiles(new StaticFileOptions
        {
            OnPrepareResponse = ctx =>
            {
                var path = ctx.Context.Request.Path.Value ?? "";

                // 1. Immutable hashed Vite assets (/assets/*.js, /assets/*.css)
                if (path.StartsWith("/assets/", StringComparison.OrdinalIgnoreCase))
                {
                    ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
                }
                // 2. Optimized images, WebP pictures, fonts, favicons
                else if (path.StartsWith("/fonts/", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".webp", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".jpeg", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".svg", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".woff2", StringComparison.OrdinalIgnoreCase) ||
                         path.EndsWith(".ico", StringComparison.OrdinalIgnoreCase))
                {
                    ctx.Context.Response.Headers.CacheControl = "public, max-age=2592000, stale-while-revalidate=86400";
                }
                // 3. SPA entry HTML must revalidate to pick up deployments immediately
                else if (path.EndsWith(".html", StringComparison.OrdinalIgnoreCase) || string.IsNullOrEmpty(path) || path == "/")
                {
                    ctx.Context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
                }
                else
                {
                    ctx.Context.Response.Headers.CacheControl = "public, max-age=86400";
                }
            }
        });
        app.MapStaticAssets();
    }

    public static void UseSpaFallbackRouting(this WebApplication app)
    {
        app.MapFallback(async (
            HttpContext httpContext,
            IWebHostEnvironment env,
            ISystemSettingsService settingsService,
            ICatalogItemService catalogService,
            IMemoryCache cache,
            CancellationToken ct) =>
        {
            return await SeoHtmlInjectionHelper.HandleSpaFallbackAsync(
                httpContext, env, settingsService, catalogService, cache, ct);
        });
    }
}
