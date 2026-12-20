//using System;
//using System.Collections.Generic;
//using System.Threading;
//using System.Threading.Tasks;
//using Microsoft.Data.Sqlite;
//using Microsoft.EntityFrameworkCore;
//using Microsoft.Extensions.Configuration;
//using Moq;
//using App.Application.DTOs.Notifications;
//using App.Application.DTOs.VisitorSubmissions;
//using App.Application.Interfaces.Auth;
//using App.Application.Interfaces.Notification;
//using App.Domain.Entities;
//using App.Domain.Entities.Notifications;
//using App.Domain.Enums;
//using App.Infrastructure.Persistence;
//using App.Infrastructure.Repositories;
//using App.Infrastructure.Services.VisitorSubmissions;
//using Xunit;

//namespace App.Unit_Tests.Services;

//public class VisitorSubmissionServiceTests : IDisposable
//{
//    private readonly Mock<INotificationService> _mockNotificationService;
//    private readonly Mock<IUserService> _mockUserService;
//    private SqliteConnection _connection;

//    public VisitorSubmissionServiceTests()
//    {
//        _mockNotificationService = new Mock<INotificationService>();
//        _mockUserService = new Mock<IUserService>();
//    }

//    // Use SQLite In-Memory to support EF Core Transactions and Execution Strategies
//    private ApplicationDbContext GetTestDbContext()
//    {
//        _connection = new SqliteConnection("DataSource=:memory:");
//        _connection.Open();

//        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
//            .UseSqlite(_connection)
//            .Options;

//        var configuration = new ConfigurationBuilder()
//            .AddInMemoryCollection(new Dictionary<string, string?>())
//            .Build();

//        var context = new ApplicationDbContext(options, configuration);
//        context.Database.EnsureCreated(); // Generate schema
//        return context;
//    }

//    public void Dispose()
//    {
//        _connection?.Dispose();
//    }

//    [Fact]
//    public async Task CreateSubmissionAsync_ValidPrivateTour_CreatesSubmissionAndNotifiesAdmins()
//    {
//        // Arrange
//        using var dbContext = GetTestDbContext();
//        var repository = new Repository<VisitorSubmission>(dbContext);
//        var mediaRepository = new Repository<VisitorSubmissionMediaAsset>(dbContext);

//        var adminId1 = Guid.NewGuid();
//        var adminId2 = Guid.NewGuid();
//        _mockUserService
//            .Setup(u => u.GetUserIdsWithPermissionAsync("Permissions.VisitorSubmissions.View"))
//            .ReturnsAsync(new List<Guid> { adminId1, adminId2 });

//        var service = new VisitorSubmissionService(
//            repository,
//            mediaRepository,
//            _mockNotificationService.Object,
//            _mockUserService.Object,
//            dbContext);

//        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));

//        var dto = new CreateVisitorSubmissionDto(
//            FullName: "Karim Benali",
//            Phone: "+213 550 00 00 00",
//            Email: "karim@example.dz",
//            BuildingName: "Flagship Catalog Item",
//            TypologyInterest: "Standard Variant",
//            Message: "Souhaite visiter le matin.",
//            Type: SubmissionType.PrivateTour,
//            PreferredDate: tomorrow,
//            PreferredTimeSlot: "09:00 - 11:00",
//            MediaAssetIds: new List<Guid>() // Added property
//        );

//        // Act
//        var result = await service.CreateSubmissionAsync(dto, "127.0.0.1", "TestAgent");

//        // Assert
//        Assert.NotNull(result);
//        Assert.NotEqual(Guid.Empty, result.Id);
//        Assert.Equal("Karim Benali", result.FullName);
//        Assert.Equal(SubmissionType.PrivateTour, result.Type);
//        Assert.Equal(tomorrow, result.PreferredDate);
//        Assert.Equal(SubmissionStatus.Pending, result.Status);
//        Assert.False(result.IsRead);

//        // Verify that notification was dispatched once to each authorized admin user
//        _mockNotificationService.Verify(
//            n => n.NotifyAsync(
//                It.Is<NotificationRequest>(r =>
//                    r.RecipientUserId == adminId1 &&
//                    r.Type == NotificationTypes.VisitorSubmission &&
//                    r.Title == "New Private Tour Request"),
//                It.IsAny<CancellationToken>()),
//            Times.Once);

//        _mockNotificationService.Verify(
//            n => n.NotifyAsync(
//                It.Is<NotificationRequest>(r =>
//                    r.RecipientUserId == adminId2 &&
//                    r.Type == NotificationTypes.VisitorSubmission &&
//                    r.Title == "New Private Tour Request"),
//                It.IsAny<CancellationToken>()),
//            Times.Once);
//    }

//    [Fact]
//    public async Task CreateSubmissionAsync_PastDateForPrivateTour_ThrowsArgumentException()
//    {
//        // Arrange
//        using var dbContext = GetTestDbContext();
//        var repository = new Repository<VisitorSubmission>(dbContext);
//        var mediaRepository = new Repository<VisitorSubmissionMediaAsset>(dbContext);

//        var service = new VisitorSubmissionService(
//            repository,
//            mediaRepository,
//            _mockNotificationService.Object,
//            _mockUserService.Object,
//            dbContext);

//        var yesterday = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));

//        var dto = new CreateVisitorSubmissionDto(
//            FullName: "Sami Alami",
//            Phone: "+213 551 11 11 11",
//            Email: "sami@example.dz",
//            BuildingName: "Flagship Catalog Item",
//            TypologyInterest: "Pro Variant",
//            Message: null,
//            Type: SubmissionType.PrivateTour,
//            PreferredDate: yesterday,
//            PreferredTimeSlot: "11:00 - 13:00",
//            MediaAssetIds: null // Added property
//        );

//        // Act & Assert
//        await Assert.ThrowsAsync<ArgumentException>(() =>
//            service.CreateSubmissionAsync(dto, "127.0.0.1", "TestAgent"));
//    }

//    [Fact]
//    public async Task CreateSubmissionAsync_MissingDateForPrivateTour_ThrowsArgumentException()
//    {
//        // Arrange
//        using var dbContext = GetTestDbContext();
//        var repository = new Repository<VisitorSubmission>(dbContext);
//        var mediaRepository = new Repository<VisitorSubmissionMediaAsset>(dbContext);

//        var service = new VisitorSubmissionService(
//            repository,
//            mediaRepository,
//            _mockNotificationService.Object,
//            _mockUserService.Object,
//            dbContext);

//        var dto = new CreateVisitorSubmissionDto(
//            FullName: "Yacine Said",
//            Phone: "+213 553 33 33 33",
//            Email: "yacine@example.dz",
//            BuildingName: null,
//            TypologyInterest: null,
//            Message: null,
//            Type: SubmissionType.PrivateTour,
//            PreferredDate: null,
//            PreferredTimeSlot: null,
//            MediaAssetIds: null // Added property
//        );

//        // Act & Assert
//        await Assert.ThrowsAsync<ArgumentException>(() =>
//            service.CreateSubmissionAsync(dto, "127.0.0.1", "TestAgent"));
//    }

//    [Fact]
//    public async Task UpdateStatusAsync_ExistingSubmission_UpdatesAndReturnsDto()
//    {
//        // Arrange
//        using var dbContext = GetTestDbContext();
//        var repository = new Repository<VisitorSubmission>(dbContext);
//        var mediaRepository = new Repository<VisitorSubmissionMediaAsset>(dbContext);

//        var entity = new VisitorSubmission
//        {
//            Id = Guid.NewGuid(),
//            FullName = "Amine Zani",
//            Phone = "+213 552 22 22 22",
//            Type = SubmissionType.GeneralInquiry,
//            Status = SubmissionStatus.Pending,
//            IsRead = false,
//            CreatedAt = DateTime.UtcNow
//        };

//        dbContext.Set<VisitorSubmission>().Add(entity);
//        await dbContext.SaveChangesAsync();

//        var service = new VisitorSubmissionService(
//            repository,
//            mediaRepository,
//            _mockNotificationService.Object,
//            _mockUserService.Object,
//            dbContext);

//        var updateDto = new UpdateSubmissionStatusDto(
//            Status: SubmissionStatus.Scheduled,
//            IsRead: true,
//            AdminNotes: "Client appelé le 21/09, rdv confirmé."
//        );

//        // Act
//        var updated = await service.UpdateStatusAsync(entity.Id, updateDto);

//        // Assert
//        Assert.NotNull(updated);
//        Assert.Equal(SubmissionStatus.Scheduled, updated.Status);
//        Assert.True(updated.IsRead);
//        Assert.Equal("Client appelé le 21/09, rdv confirmé.", updated.AdminNotes);
//    }
//}