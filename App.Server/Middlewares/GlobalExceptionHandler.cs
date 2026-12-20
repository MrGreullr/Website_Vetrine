using App.Application.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using System.Diagnostics;

namespace App.Server.Middlewares
{
    public class GlobalExceptionHandler : IExceptionHandler
    {
        private readonly ILogger<GlobalExceptionHandler> _logger;

        public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
        {
            _logger = logger;
        }

        public async ValueTask<bool> TryHandleAsync(
            HttpContext httpContext,
            Exception exception,
            CancellationToken cancellationToken)
        {
            var (statusCode, title, detail) = MapException(exception);

            _logger.LogError(
                exception,
                "HTTP {StatusCode} – {Title}: {Detail} | Path: {Path} | TraceId: {TraceId}",
                statusCode,
                title,
                detail,
                httpContext.Request.Path,
                Activity.Current?.Id ?? httpContext.TraceIdentifier
            );

            var problemDetails = new ProblemDetails
            {
                Type = GetRfcTypeUri(statusCode),
                Title = title,
                Status = statusCode,
                Detail = detail,
                Instance = $"{httpContext.Request.Method} {httpContext.Request.Path}"
            };

            if (exception is ValidationException validationEx && validationEx.Errors.Any())
            {
                problemDetails.Extensions["errors"] = validationEx.Errors;
            }

            httpContext.Response.StatusCode = statusCode;
            httpContext.Response.ContentType = "application/problem+json";

            await httpContext.Response.WriteAsJsonAsync(problemDetails, cancellationToken);

            return true;
        }

        private static string GetRfcTypeUri(int statusCode)
        {
            return statusCode switch
            {
                StatusCodes.Status400BadRequest => "https://tools.ietf.org/html/rfc7231#section-6.5.1",
                StatusCodes.Status401Unauthorized => "https://tools.ietf.org/html/rfc7235#section-3.1",
                StatusCodes.Status403Forbidden => "https://tools.ietf.org/html/rfc7231#section-6.5.3",
                StatusCodes.Status404NotFound => "https://tools.ietf.org/html/rfc7231#section-6.5.4",
                StatusCodes.Status409Conflict => "https://tools.ietf.org/html/rfc7231#section-6.5.8",
                StatusCodes.Status500InternalServerError => "https://tools.ietf.org/html/rfc7231#section-6.6.1",
                _ => "https://tools.ietf.org/html/rfc7231" // Fallback to general specification
            };
        }

        private static (int StatusCode, string Title, string Detail) MapException(Exception exception)
        {
            return exception switch
            {
                NotFoundException ex => (StatusCodes.Status404NotFound, "Resource Not Found", ex.Message),
                ValidationException ex => (StatusCodes.Status400BadRequest, "Validation Failed", ex.Message),
                UnauthorizedException ex => (StatusCodes.Status401Unauthorized, "Unauthorized", ex.Message),
                ForbiddenException ex => (StatusCodes.Status403Forbidden, "Forbidden", ex.Message),
                ConflictException ex => (StatusCodes.Status409Conflict, "Conflict", ex.Message),
                FileNotFoundException ex => (StatusCodes.Status404NotFound, "Resource Not Found", ex.Message),
                KeyNotFoundException ex => (StatusCodes.Status404NotFound, "Resource Not Found", ex.Message),
                UnauthorizedAccessException ex => (StatusCodes.Status401Unauthorized, "Unauthorized", ex.Message),
                ArgumentNullException ex => (StatusCodes.Status400BadRequest, "Bad Request", ex.Message),
                ArgumentException ex => (StatusCodes.Status400BadRequest, "Bad Request", ex.Message),
                _ => (StatusCodes.Status500InternalServerError,
                      "Internal Server Error",
                      "An unexpected error occurred. Please try again later.")
            };
        }
    }
}