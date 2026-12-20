using Microsoft.EntityFrameworkCore;
using App.Application.DTOs.Notifications;
using App.Application.Interfaces.Notification;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities.Notifications;

namespace App.Infrastructure.Notifications
{
    public class NotificationService : INotificationService
    {
        private readonly IRepository<Notification> _repository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly INotificationDispatchQueue _dispatchQueue;

        public NotificationService(
            IRepository<Notification> repository,
            IUnitOfWork unitOfWork,
            INotificationDispatchQueue dispatchQueue)
        {
            _repository = repository;
            _unitOfWork = unitOfWork;
            _dispatchQueue = dispatchQueue;
        }

        public async Task<Guid> NotifyAsync(
            NotificationRequest request,
            CancellationToken cancellationToken = default)
        {
            var notification = new Notification(
                request.RecipientUserId,
                request.Type,
                request.Title,
                request.Message,
                request.Data,
                request.ExpiresAt);

            await _repository.AddAsync(notification, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await _dispatchQueue.QueueNotificationAsync(notification.Id, cancellationToken);
            return notification.Id;
        }

        public async Task<IEnumerable<NotificationDto>> GetForUserAsync(
            Guid userId,
            int take,
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow;
            var cap = take <= 0 ? 100 : Math.Min(take, 100);

            // Full inbox: read and unread, bounded and ordered like the unread query
            var notifications = await _repository.AsQueryable()
                .Where(n => n.RecipientUserId == userId
                         && (n.ExpiresAt == null || n.ExpiresAt > now))
                .OrderByDescending(n => n.CreatedAt)
                .Take(cap)
                .ToListAsync(cancellationToken);

            return notifications.Select(MapToDto);
        }

        public async Task<IEnumerable<NotificationDto>> GetUnreadForUserAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow;

            // Added bounding and explicit ordering to prevent unconstrained payloads
            var notifications = await _repository.AsQueryable()
                .Where(n => n.RecipientUserId == userId
                         && n.ReadAt == null
                         && (n.ExpiresAt == null || n.ExpiresAt > now))
                .OrderByDescending(n => n.CreatedAt)
                .Take(100)
                .ToListAsync(cancellationToken);

            return notifications.Select(MapToDto);
        }

        public async Task MarkAsReadAsync(
            Guid notificationId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var notification = await _repository.GetByIdAsync(notificationId, cancellationToken);

            if (notification != null && notification.RecipientUserId == userId)
            {
                if (notification.ReadAt == null) // Make idempotent
                {
                    notification.MarkAsRead(DateTime.UtcNow);
                    await _unitOfWork.SaveChangesAsync(cancellationToken);
                }
            }
        }

        public async Task MarkAllAsReadAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            await _repository.AsQueryable()
                .Where(n => n.RecipientUserId == userId && n.ReadAt == null)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(n => n.ReadAt, DateTime.UtcNow),
                    cancellationToken);
        }
        public async Task MarkAsUnreadAsync(
            Guid notificationId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var notification = await _repository.GetByIdAsync(notificationId, cancellationToken);
            if (notification != null && notification.RecipientUserId == userId && notification.ReadAt != null)
            {
                notification.MarkAsUnread(); // Resets ReadAt to null
                await _unitOfWork.SaveChangesAsync(cancellationToken);
            }
        }

        public async Task DeleteAsync(
            Guid notificationId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var notification = await _repository.GetByIdAsync(notificationId, cancellationToken);

            // Verify ownership before deleting
            if (notification != null && notification.RecipientUserId == userId)
            {
                // Pass the Guid, not the entity object
                await _repository.DeleteAsync(notificationId, cancellationToken);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
            }
        }

        private static NotificationDto MapToDto(Notification n) =>
            new(
                n.Id,
                n.RecipientUserId,
                n.Type,
                n.Title,
                n.Message,
                n.Data,
                n.CreatedAt,
                n.ReadAt);
    }
}