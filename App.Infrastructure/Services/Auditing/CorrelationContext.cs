using Microsoft.AspNetCore.Http;
using App.Application.Interfaces.Auditing;
using System;

namespace App.Infrastructure.Services.Auditing
{
    /// <summary>
    /// HTTP request-based implementation of ICorrelationContext.
    /// Extracts correlation data from the current HTTP context.
    /// </summary>
    public class CorrelationContext : ICorrelationContext
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CorrelationContext(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        public string CorrelationId
        {
            get
            {
                var httpContext = _httpContextAccessor.HttpContext;
                if (httpContext == null)
                    return Guid.NewGuid().ToString("n");

                // Prefer existing correlation ID from header
                if (httpContext.Request.Headers.TryGetValue("X-Correlation-ID", out var headerValue)
                    && !string.IsNullOrWhiteSpace(headerValue))
                {
                    return headerValue.ToString();
                }

                // Fall back to trace identifier or generate new
                if (!string.IsNullOrWhiteSpace(httpContext.TraceIdentifier))
                    return httpContext.TraceIdentifier;

                return Guid.NewGuid().ToString("n");
            }
        }

        public string? RequestPath
        {
            get
            {
                var httpContext = _httpContextAccessor.HttpContext;
                if (httpContext == null) return null;
                return httpContext.Request.Path;
            }
        }

        public string? SourceIp
        {
            get
            {
                var httpContext = _httpContextAccessor.HttpContext;
                if (httpContext == null) return null;

                // Check for forwarded header first (when behind proxy/load balancer)
                if (httpContext.Request.Headers.TryGetValue("X-Forwarded-For", out var forwardedFor)
                    && !string.IsNullOrWhiteSpace(forwardedFor))
                {
                    var ips = forwardedFor.ToString().Split(',', StringSplitOptions.TrimEntries);
                    if (ips.Length > 0)
                        return ips[0];
                }

                return httpContext.Connection.RemoteIpAddress?.ToString();
            }
        }

        public string? UserAgent
        {
            get
            {
                var httpContext = _httpContextAccessor.HttpContext;
                if (httpContext == null) return null;

                if (httpContext.Request.Headers.TryGetValue("User-Agent", out var userAgent)
                    && !string.IsNullOrWhiteSpace(userAgent))
                {
                    return userAgent.ToString();
                }

                return null;
            }
        }
    }
}
