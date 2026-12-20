using Microsoft.Extensions.Configuration;
using App.Application.DTOs.Media;
using App.Application.Interfaces.Media;
using System.Threading.Channels;

namespace App.Infrastructure.Services.Media
{
    public class MediaQueueFullException : InvalidOperationException
    {
        public MediaQueueFullException()
            : base("The media processing queue is currently full. Please try again later.") { }
    }

    public class MediaQueue : IMediaQueue
    {
        private readonly Channel<MediaProcessingJob> _channel;

        public MediaQueue(IConfiguration config)
        {
            var maxQueueCapacity = config.GetValue<int>("MediaSettings:MaxQueueCapacity", 1000);

            // FIX Low 8: Prevent Channel.CreateBounded from throwing on invalid configs
            if (maxQueueCapacity <= 0) maxQueueCapacity = 1000;

            var options = new BoundedChannelOptions(maxQueueCapacity)
            {
                FullMode = BoundedChannelFullMode.DropWrite,
                SingleReader = true,
                SingleWriter = false
            };

            _channel = Channel.CreateBounded<MediaProcessingJob>(options);
        }

        public ValueTask EnqueueAsync(MediaProcessingJob job, CancellationToken ct = default)
        {
            // TryWrite immediately returns false if the queue is full without blocking the caller thread
            if (!_channel.Writer.TryWrite(job))
            {
                throw new MediaQueueFullException();
            }

            return ValueTask.CompletedTask;
        }

        public async ValueTask<MediaProcessingJob> DequeueAsync(CancellationToken ct = default)
        {
            return await _channel.Reader.ReadAsync(ct);
        }
    }
}