using Microsoft.AspNetCore.Routing;
using App.Infrastructure.Endpoints;
using App.Server.Endpoints;

namespace App.Server
{
    /// <summary>
    /// Centralized bootstrap for mapping all application endpoints.
    /// Keeps the Program.cs clean and modular.
    /// </summary>
    public static class EndpointBootstrap
    {
        public static void MapApplicationEndpoints(this IEndpointRouteBuilder app)
        {
            // Register all domain endpoint groups here
            app.MapAuthEndpoints();
            app.MapRoleEndpoints();
            app.MapUserEndpoints();
            app.MapAuditEndpoints();
            app.MapMediaEndpoints();
            app.MapSettingsEndpoints();
            app.MapNotificationEndpoints();
            app.MapVisitorSubmissionEndpoints();
            app.MapCatalogEndpoints();
            app.MapArchiveEndpoints();
        }

        public static void MapFeatureEndpoints(this IEndpointRouteBuilder app)
        {
            var existingRoutes = new HashSet<string>();

            // After all feature endpoint mapping
            var endpoints = app.DataSources
                .SelectMany(ds => ds.Endpoints)
                .OfType<RouteEndpoint>();

            foreach (var endpoint in endpoints)
            {
                var route = endpoint.RoutePattern.RawText ?? string.Empty;

                // FIX: Automatically skip ANY route that is empty or has a file extension (e.g., .svg, .txt, .html)
                if (string.IsNullOrEmpty(route) || Path.HasExtension(route))
                {
                    continue;
                }

                var httpMethods = endpoint.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods ?? new[] { "ANY" };

                foreach (var method in httpMethods)
                {
                    var uniqueRouteKey = $"{method.ToUpper()}:{route}";

                    if (!existingRoutes.Add(uniqueRouteKey))
                    {
                        throw new InvalidOperationException(
                            $"Duplicate endpoint route detected: {method} {route}. " +
                            $"Check that Map*Endpoints() is not called twice or mapped in multiple places.");
                    }
                }
            }
        }
    }
}