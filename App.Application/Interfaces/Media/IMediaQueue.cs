using App.Application.DTOs.Media;

namespace App.Application.Interfaces.Media
{
    public interface IMediaQueue
    {
        ValueTask EnqueueAsync(MediaProcessingJob job, CancellationToken ct = default);
        ValueTask<MediaProcessingJob> DequeueAsync(CancellationToken ct = default);
    }
}
