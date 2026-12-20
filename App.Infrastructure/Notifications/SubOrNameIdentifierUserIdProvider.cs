using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;

namespace App.Infrastructure.Notifications
{
    /// <summary>
    /// Resolves the SignalR user ID from the connection's authentication claims.
    /// Tries 'sub' (standard JWT claim) first, then falls back to NameIdentifier
    /// to match the claim resolution logic used elsewhere in the auth pipeline.
    /// </summary>
    public class SubOrNameIdentifierUserIdProvider : IUserIdProvider
    {
        public string? GetUserId(HubConnectionContext connection)
        {
            return connection.User?.FindFirst("sub")?.Value
                ?? connection.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        }
    }
}
