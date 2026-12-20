using App.Application.Interfaces.Caching; // Added using directive
using App.Application.Interfaces.Settings;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using App.Infrastructure.Services.Settings;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using NSubstitute;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Settings
{
    public class SystemSettingsServiceTests
    {
        private readonly ApplicationDbContext _context;
        private readonly IMemoryCache _cache;
        private readonly ICacheInvalidator _cacheInvalidator; // Added Mock
        private readonly SystemSettingsService _service;

        public SystemSettingsServiceTests()
        {
            var config = Substitute.For<IConfiguration>();
            config["SecuritySettings:EncryptionKey"].Returns("12345678901234567890123456789012");

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            _context = new ApplicationDbContext(options, config);
            _cache = new MemoryCache(new MemoryCacheOptions());
            _cacheInvalidator = Substitute.For<ICacheInvalidator>(); // Instantiated Mock

            // Added mock to constructor
            _service = new SystemSettingsService(_context, _cache, _cacheInvalidator);
        }

        [Fact]
        public async Task GetValueAsync_ReturnsValueFromDb_WhenNotCached()
        {
            // Arrange
            _context.SystemSettings.Add(new SystemSetting { Key = "TestKey", Value = "DbValue" });
            await _context.SaveChangesAsync();

            // Act
            var result = await _service.GetValueAsync("TestKey");

            // Assert
            result.Should().Be("DbValue");
            _cacheInvalidator.Received(1).TrackKey(Arg.Any<string>()); // Verify interaction
        }

        [Fact]
        public async Task GetValueAsync_ReturnsCachedValue_OnSecondCall()
        {
            // Arrange
            _context.SystemSettings.Add(new SystemSetting { Key = "TestKey", Value = "Original" });
            await _context.SaveChangesAsync();

            // Act - first call caches the value
            var first = await _service.GetValueAsync("TestKey");

            // Modify DB directly
            var setting = _context.SystemSettings.First(s => s.Key == "TestKey");
            setting.Value = "Changed";
            await _context.SaveChangesAsync();

            // Act - second call should return cached (old) value
            var second = await _service.GetValueAsync("TestKey");

            // Assert
            first.Should().Be("Original");
            second.Should().Be("Original"); // cached, not the changed DB value
        }

        [Fact]
        public async Task GetValueAsync_ReturnsNullForMissingKey_AndCachesNull()
        {
            // Act - first call
            var first = await _service.GetValueAsync("MissingKey");

            // Assert
            first.Should().BeNull();

            // Act - second call should also return null from cache (no exception)
            var second = await _service.GetValueAsync("MissingKey");
            second.Should().BeNull();
        }

        [Fact]
        public async Task UpdateSettingAsync_CreatesNewSetting_WhenKeyDoesNotExist()
        {
            // Act
            await _service.UpdateSettingAsync("NewKey", "NewValue", "Description");

            // Assert
            var fromDb = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "NewKey");
            fromDb.Should().NotBeNull();
            fromDb!.Value.Should().Be("NewValue");
            fromDb.Description.Should().Be("Description");
        }

        [Fact]
        public async Task UpdateSettingAsync_UpdatesExistingSettingValue()
        {
            // Arrange
            _context.SystemSettings.Add(new SystemSetting { Key = "ExistingKey", Value = "OldValue" });
            await _context.SaveChangesAsync();

            // Act
            await _service.UpdateSettingAsync("ExistingKey", "UpdatedValue");

            // Assert
            var fromDb = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "ExistingKey");
            fromDb.Should().NotBeNull();
            fromDb!.Value.Should().Be("UpdatedValue");
        }

        [Fact]
        public async Task UpdateSettingAsync_ClearsCacheAfterUpdate()
        {
            // Arrange
            _context.SystemSettings.Add(new SystemSetting { Key = "CacheKey", Value = "Before" });
            await _context.SaveChangesAsync();

            // Prime the cache
            var before = await _service.GetValueAsync("CacheKey");
            before.Should().Be("Before");

            // Act
            await _service.UpdateSettingAsync("CacheKey", "After");

            // Assert - next read should be fresh from DB
            var after = await _service.GetValueAsync("CacheKey");
            after.Should().Be("After");

            _cacheInvalidator.Received(1).UntrackKey(Arg.Any<string>()); // Verify interaction
        }
    }
}