using App.Infrastructure.Notifications;
using FluentAssertions;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Notifications
{
    public class NotificationDispatchQueueTests
    {
        [Fact]
        public async Task QueueNotificationAsync_ShouldEnQueueAndDequeueInOrder()
        {
            // Arrange
            var queue = new NotificationDispatchQueue();
            var id1 = Guid.NewGuid();
            var id2 = Guid.NewGuid();

            // Act
            await queue.QueueNotificationAsync(id1);
            await queue.QueueNotificationAsync(id2);

            var result1 = await queue.DequeueAsync();
            var result2 = await queue.DequeueAsync();

            // Assert
            result1.Should().Be(id1);
            result2.Should().Be(id2);
        }
    }
}
