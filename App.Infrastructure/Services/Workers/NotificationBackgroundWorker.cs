using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using App.Application.DTOs.Notifications;
using App.Application.Interfaces.Notification;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities.Notifications;
using System.Collections.Concurrent;

namespace App.Infrastructure.Services.Workers
{
    [Authorize]
    public class NotificationHub : Hub { }

    public class NotificationBackgroundWorker : BackgroundService
    {
        private readonly INotificationDispatchQueue _queue;
        private readonly IHubContext<NotificationHub> _hubContext;
        private readonly ConcurrentDictionary<Task, byte> _inFlightTasks = new();
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<NotificationBackgroundWorker> _logger;

        public NotificationBackgroundWorker(
            INotificationDispatchQueue queue,
            IHubContext<NotificationHub> hubContext,
            IServiceScopeFactory scopeFactory,
            ILogger<NotificationBackgroundWorker> logger)
        {
            _queue = queue;
            _hubContext = hubContext;
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Notification Background Worker started.");
        var throttler = new SemaphoreSlim(10);

        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                var notificationId = await _queue.DequeueAsync(stoppingToken);
                await throttler.WaitAsync(stoppingToken);

                var dispatchTask = Task.Run(async () =>
                {
                    try
                    {
                        using var scope = _scopeFactory.CreateScope();
                        var repo = scope.ServiceProvider.GetRequiredService<IRepository<Notification>>();
                        var notification = await repo.GetByIdAsync(notificationId, stoppingToken);
                        if (notification == null) return;

                        var dto = new NotificationDto(notification.Id, notification.RecipientUserId, notification.Type, notification.Title, notification.Message, notification.Data, notification.CreatedAt, notification.ReadAt);
                        
                        int retries = 3;
                        while (retries > 0)
                        {
                            try
                            {
                                await _hubContext.Clients.User(dto.RecipientUserId.ToString()).SendAsync("ReceiveNotification", dto, stoppingToken);
                                break; 
                            }
                            catch (Exception) when (retries > 1 && !stoppingToken.IsCancellationRequested)
                            {
                                retries--;
                                await Task.Delay(500, stoppingToken);
                            }
                        }
                    }
                    catch (OperationCanceledException) { /* Quiet drain during shutdown */ }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to dispatch notification {NotificationId}", notificationId);
                    }
                    finally
                    {
                        throttler.Release();
                    }
                }, stoppingToken);

                _inFlightTasks.TryAdd(dispatchTask, 0);
                _ = dispatchTask.ContinueWith(t => _inFlightTasks.TryRemove(t, out _), TaskContinuationOptions.ExecuteSynchronously);
            }
        }
        catch (OperationCanceledException) { /* Worker stopping */ }
        finally
        {
            _logger.LogInformation("Draining {Count} in-flight notification dispatches...", _inFlightTasks.Count);
            await Task.WhenAll(_inFlightTasks.Keys.ToArray());
            _logger.LogInformation("Notification Background Worker stopped.");
        }
    }
    }
}