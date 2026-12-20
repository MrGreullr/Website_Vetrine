using App.Application.Interfaces.Sequencing;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using App.Infrastructure.Services.Sequencing;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using NSubstitute;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Sequencing
{
    public class ServerSequenceServiceTests
    {
        private readonly IDbContextFactory<ApplicationDbContext> _factoryMock;
        private readonly ISequenceService _service;
        private readonly string _dbName;
        private readonly IConfiguration _config;

        public ServerSequenceServiceTests()
        {
            _dbName = Guid.NewGuid().ToString();
            _config = Substitute.For<IConfiguration>();
            _config["SecuritySettings:EncryptionKey"].Returns("12345678901234567890123456789012");

            _factoryMock = Substitute.For<IDbContextFactory<ApplicationDbContext>>();
            _service = new ServerSequenceService(_factoryMock);
        }

        private ApplicationDbContext CreateContext()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(_dbName)
                .Options;
            return new ApplicationDbContext(options, _config);
        }

        [Fact]
        public async Task GenerateNextIdAsync_FirstCallForNewPrefixYear_ReturnsFormattedId()
        {
            // Arrange
            var ctx = CreateContext();
            _factoryMock.CreateDbContextAsync().Returns(ctx);

            // Act
            var result = await _service.GenerateNextIdAsync("PREFIX", 2026);

            // Assert
            result.Should().Be("PREFIX-2026-00001");
        }

        [Fact]
        public async Task GenerateNextIdAsync_SecondCall_IncrementsSequence()
        {
            // Arrange
            var ctx1 = CreateContext();
            var ctx2 = CreateContext();
            _factoryMock.CreateDbContextAsync().Returns(ctx1, ctx2);

            // Act
            var first = await _service.GenerateNextIdAsync("PREFIX", 2026);
            var second = await _service.GenerateNextIdAsync("PREFIX", 2026);

            // Assert
            first.Should().Be("PREFIX-2026-00001");
            second.Should().Be("PREFIX-2026-00002");
        }

        [Fact]
        public async Task GenerateNextIdAsync_DifferentPrefixYear_HasIndependentSequence()
        {
            // Arrange
            var ctx1 = CreateContext();
            var ctx2 = CreateContext();
            _factoryMock.CreateDbContextAsync().Returns(ctx1, ctx2);

            // Act
            var first = await _service.GenerateNextIdAsync("INV", 2026);
            var second = await _service.GenerateNextIdAsync("EMP", 2026);

            // Assert
            first.Should().Be("INV-2026-00001");
            second.Should().Be("EMP-2026-00001");
        }

        [Fact]
        public async Task GenerateNextIdAsync_CustomPadding_WorksCorrectly()
        {
            // Arrange
            var ctx = CreateContext();
            _factoryMock.CreateDbContextAsync().Returns(ctx);

            // Act
            var result = await _service.GenerateNextIdAsync("PREFIX", 2026, padding: 3);

            // Assert
            result.Should().Be("PREFIX-2026-001");
        }
    }
}
