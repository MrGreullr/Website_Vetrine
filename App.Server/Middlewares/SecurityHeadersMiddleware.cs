using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Hosting;

namespace App.Server.Middlewares
{
    public class SecurityHeadersMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IWebHostEnvironment _env;

        public SecurityHeadersMiddleware(RequestDelegate next, IWebHostEnvironment env)
        {
            _next = next;
            _env = env;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            context.Response.Headers.Append("X-Frame-Options", "DENY");
            context.Response.Headers.Append("X-Content-Type-Options", "nosniff");
            context.Response.Headers.Append("Referrer-Policy", "strict-origin-when-cross-origin");
            context.Response.Headers.Append("Permissions-Policy",
                "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()");

            // SEC-04: Strict CSP in production (omit unsafe-eval, restrict WebSockets)
            var scriptSrc = _env.IsDevelopment()
                ? "'self' 'unsafe-inline' 'unsafe-eval'"
                : "'self' 'unsafe-inline'";

            var connectSrc = _env.IsDevelopment()
                ? "'self' ws: wss:"
                : "'self' wss:";

            context.Response.Headers.Append("Content-Security-Policy",
                $"default-src 'self'; " +
                $"script-src {scriptSrc}; " +
                $"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                $"img-src 'self' data: blob: https:; " +
                $"font-src 'self' data: https://fonts.gstatic.com; " +
                $"connect-src {connectSrc}; " +
                $"frame-ancestors 'none'; " +
                $"base-uri 'self'; " +
                $"form-action 'self';");

            await _next(context);
        }
    }

    public static class SecurityHeadersMiddlewareExtensions
    {
        public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app)
        {
            return app.UseMiddleware<SecurityHeadersMiddleware>();
        }
    }
}