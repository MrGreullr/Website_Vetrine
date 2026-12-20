using Microsoft.AspNetCore.Mvc;
using App.Application.Interfaces.Notification;
using App.Application.Interfaces.Auth;
using App.Application.Security;

namespace App.Server.Endpoints
{
    public static class NotificationEndpoints
    {
        public static void MapNotificationEndpoints(this IEndpointRouteBuilder routes)
        {
            var group = routes.MapGroup("/api/notifications")
                              .RequireAuthorization()
                              .RequireRateLimiting("writeOnly") // Split policy to protect reads vs writes
                              .WithTags("Notifications");

            // GET /api/notifications — full inbox (read + unread), most recent first
            group.MapGet("/", async (
                [FromServices] INotificationService notificationService,
                [FromServices] ICurrentUserService currentUser,
                CancellationToken ct) =>
            {
                if (currentUser.UserId == null) return Results.Unauthorized();

                var notifications = await notificationService.GetForUserAsync(currentUser.UserId.Value, 100, ct);
                return Results.Ok(notifications);
            })
            .WithName("GetAllNotifications")
            .RequireRateLimiting("readOnly")
            .RequireAuthorization(Permissions.Notifications.View);

            // GET /api/notifications/unread
            group.MapGet("/unread", async (
                [FromServices] INotificationService notificationService,
                [FromServices] ICurrentUserService currentUser,
                CancellationToken ct) =>
            {
                if (currentUser.UserId == null) return Results.Unauthorized();

                var notifications = await notificationService.GetUnreadForUserAsync(currentUser.UserId.Value, ct);
                return Results.Ok(notifications);
            })
            .WithName("GetUnreadNotifications")
            .RequireRateLimiting("readOnly")
            .RequireAuthorization(Permissions.Notifications.View);

            // PATCH /api/notifications/{id}/read
            group.MapPatch("/{id:guid}/read", async (
                Guid id,
                [FromServices] INotificationService notificationService,
                [FromServices] ICurrentUserService currentUser,
                CancellationToken ct) =>
            {
                if (currentUser.UserId == null) return Results.Unauthorized();

                // Removed the 'var success =' variable assignment to match the void (Task) return type
                await notificationService.MarkAsReadAsync(id, currentUser.UserId.Value, ct);
                return Results.NoContent();
            })
            .WithName("MarkNotificationAsRead")
            .RequireAuthorization(Permissions.Notifications.Edit);

            // PATCH /api/notifications/read-all
            group.MapPatch("/read-all", async (
                [FromServices] INotificationService notificationService,
                [FromServices] ICurrentUserService currentUser,
                CancellationToken ct) =>
            {
                if (currentUser.UserId == null) return Results.Unauthorized();

                await notificationService.MarkAllAsReadAsync(currentUser.UserId.Value, ct);
                return Results.NoContent();
            })
            .WithName("MarkAllNotificationsAsRead")
            .RequireAuthorization(Permissions.Notifications.Edit);
            
            // PATCH /api/notifications/{id}/unread
            group.MapPatch("/{id:guid}/unread", async (
                Guid id,
                [FromServices] INotificationService notificationService,
                [FromServices] ICurrentUserService currentUser,
                CancellationToken ct) =>
            {
                if (currentUser.UserId == null) return Results.Unauthorized();

                await notificationService.MarkAsUnreadAsync(id, currentUser.UserId.Value, ct);
                return Results.NoContent();
            })
            .WithName("MarkNotificationAsUnread")
            .RequireAuthorization(Permissions.Notifications.Edit);

            // DELETE /api/notifications/{id}
            group.MapDelete("/{id:guid}", async (
                Guid id,
                [FromServices] INotificationService notificationService,
                [FromServices] ICurrentUserService currentUser,
                CancellationToken ct) =>
            {
                if (currentUser.UserId == null) return Results.Unauthorized();

                await notificationService.DeleteAsync(id, currentUser.UserId.Value, ct);
                return Results.NoContent();
            })
            .WithName("DeleteNotification")
            .RequireAuthorization(Permissions.Notifications.Edit);
        }
    }
}