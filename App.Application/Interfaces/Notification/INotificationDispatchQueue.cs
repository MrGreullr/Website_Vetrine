using System.Threading.Channels;

namespace App.Application.Interfaces.Notification
{
    public interface INotificationDispatchQueue
    {
        ValueTask QueueNotificationAsync(Guid notificationId, CancellationToken ct = default);
        ValueTask<Guid> DequeueAsync(CancellationToken ct = default);
    }
}
