using App.Application.DTOs.Notifications;
using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.Interfaces.Notification
{
    public interface INotificationService
    {
        Task<Guid> NotifyAsync(NotificationRequest request, CancellationToken cancellationToken = default);
        Task<IEnumerable<NotificationDto>> GetForUserAsync(Guid userId, int take, CancellationToken cancellationToken = default);
        Task<IEnumerable<NotificationDto>> GetUnreadForUserAsync(Guid userId, CancellationToken cancellationToken = default);
        Task MarkAsReadAsync(Guid notificationId, Guid userId, CancellationToken cancellationToken = default);
        Task MarkAsUnreadAsync(Guid notificationId, Guid userId, CancellationToken cancellationToken = default);
        Task MarkAllAsReadAsync(Guid userId, CancellationToken cancellationToken = default);
        Task DeleteAsync(Guid notificationId, Guid userId, CancellationToken cancellationToken = default);
    }
}
