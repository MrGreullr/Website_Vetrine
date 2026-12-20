using App.Application.Interfaces.Notification;
using System.Threading.Channels;

namespace App.Infrastructure.Notifications
{
    public class NotificationDispatchQueue : INotificationDispatchQueue
    {
        private readonly Channel<Guid> _queue;

        public NotificationDispatchQueue()
        {
            // Unbounded channel optimized for a single consumer background worker
            _queue = Channel.CreateUnbounded<Guid>(new UnboundedChannelOptions
            {
                SingleReader = true
            });
        }

        public ValueTask QueueNotificationAsync(Guid notificationId, CancellationToken cancellationToken = default)
        {
            return _queue.Writer.WriteAsync(notificationId, cancellationToken);
        }

        public ValueTask<Guid> DequeueAsync(CancellationToken cancellationToken = default)
        {
            return _queue.Reader.ReadAsync(cancellationToken);
        }
    }
}
