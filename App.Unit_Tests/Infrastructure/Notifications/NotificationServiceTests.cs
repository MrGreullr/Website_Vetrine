using App.Application.DTOs.Notifications;
using App.Application.Interfaces.Notification;
using App.Application.Interfaces.Repositories;
using App.Domain.Entities.Notifications;
using App.Infrastructure.Notifications;
using Moq;
using FluentAssertions;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Notifications
{
    public class NotificationServiceTests
    {
        private readonly Mock<IRepository<Notification>> _repositoryMock = new();
        private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
        private readonly Mock<INotificationDispatchQueue> _dispatchQueueMock = new();
        private readonly NotificationService _service;

        public NotificationServiceTests()
        {
            _service = new NotificationService(
                _repositoryMock.Object,
                _unitOfWorkMock.Object,
                _dispatchQueueMock.Object);
        }

    [Fact]
    public async Task NotifyAsync_ShouldPersistNotificationAndPushToQueue()
    {
        // Arrange
        var request = new NotificationRequest(
            Guid.NewGuid(),
            "SystemAlert",
            "Update Available",
            "New version deployed.");

        // Simulate EF Core assigning a Guid upon repository Add
        _repositoryMock
            .Setup(r => r.AddAsync(It.IsAny<Notification>(), It.IsAny<CancellationToken>()))
            .Callback<Notification, CancellationToken>((entity, _) =>
            {
                // Set Id via reflection if setter is private
                typeof(Notification)
                    .GetProperty(nameof(Notification.Id))?
                    .SetValue(entity, Guid.NewGuid());
            })
            .Returns(Task.CompletedTask);

        // Act
        var resultId = await _service.NotifyAsync(request);

        // Assert
        resultId.Should().NotBeEmpty();
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        _dispatchQueueMock.Verify(d => d.QueueNotificationAsync(resultId, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
        public async Task MarkAsReadAsync_ShouldUpdate_WhenUserIsOwnerAndUnread()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var notification = new Notification(userId, "Type", "Title", "Msg");
            var notificationId = notification.Id;

            _repositoryMock.Setup(r => r.GetByIdAsync(notificationId, It.IsAny<CancellationToken>()))
                .ReturnsAsync(notification);

            // Act
            await _service.MarkAsReadAsync(notificationId, userId);

            // Assert
            notification.ReadAt.Should().NotBeNull();
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task MarkAsReadAsync_ShouldNotUpdate_WhenUserIsNotOwner()
        {
            // Arrange
            var ownerId = Guid.NewGuid();
            var otherUserId = Guid.NewGuid();
            var notification = new Notification(ownerId, "Type", "Title", "Msg");

            _repositoryMock.Setup(r => r.GetByIdAsync(notification.Id, It.IsAny<CancellationToken>()))
                .ReturnsAsync(notification);

            // Act
            await _service.MarkAsReadAsync(notification.Id, otherUserId);

            // Assert
            notification.ReadAt.Should().BeNull();
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task MarkAsUnreadAsync_ShouldResetReadAt_WhenUserIsOwnerAndRead()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var notification = new Notification(userId, "Type", "Title", "Msg");
            notification.MarkAsRead(DateTime.UtcNow);

            _repositoryMock.Setup(r => r.GetByIdAsync(notification.Id, It.IsAny<CancellationToken>()))
                .ReturnsAsync(notification);

            // Act
            await _service.MarkAsUnreadAsync(notification.Id, userId);

            // Assert
            notification.ReadAt.Should().BeNull();
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task DeleteAsync_ShouldCallRepositoryDelete_WhenUserIsOwner()
        {
            // Arrange
            var userId = Guid.NewGuid();
            var notification = new Notification(userId, "Type", "Title", "Msg");

            _repositoryMock.Setup(r => r.GetByIdAsync(notification.Id, It.IsAny<CancellationToken>()))
                .ReturnsAsync(notification);

            // Act
            await _service.DeleteAsync(notification.Id, userId);

            // Assert
            _repositoryMock.Verify(r => r.DeleteAsync(notification.Id, It.IsAny<CancellationToken>()), Times.Once);
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        }
    }
}
