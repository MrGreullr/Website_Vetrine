using App.Domain.Entities.Notifications;
using FluentAssertions;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Notifications
{
    public class NotificationDomainTests
    {
        [Fact]
        public void Constructor_ShouldInitializeProperties()
        {
            // Arrange
            var userId = Guid.NewGuid();

            // Act
            var notification = new Notification(
                userId,
                "ProjectCreated",
                "Project Created",
                "Your project was created.",
                "{ \"id\": 1 }",
                DateTime.UtcNow.AddDays(1));

            // Assert
            notification.RecipientUserId.Should().Be(userId);
            notification.Type.Should().Be("ProjectCreated");
            notification.Title.Should().Be("Project Created");
            notification.Message.Should().Be("Your project was created.");
            notification.Data.Should().Be("{ \"id\": 1 }");
            notification.ReadAt.Should().BeNull();
            notification.ExpiresAt.Should().NotBeNull();
        }

        [Fact]
        public void MarkAsRead_ShouldSetReadAtTimestamp()
        {
            // Arrange
            var notification = new Notification(Guid.NewGuid(), "System", "Title", "Message");
            var readTime = DateTime.UtcNow;

            // Act
            notification.MarkAsRead(readTime);

            // Assert
            notification.ReadAt.Should().Be(readTime);
        }

        [Fact]
        public void MarkAsUnread_ShouldResetReadAtToNull()
        {
            // Arrange
            var notification = new Notification(Guid.NewGuid(), "System", "Title", "Message");
            notification.MarkAsRead(DateTime.UtcNow);

            // Act
            notification.MarkAsUnread();

            // Assert
            notification.ReadAt.Should().BeNull();
        }
    }
}
