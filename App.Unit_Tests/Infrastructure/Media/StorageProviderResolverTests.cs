using App.Application.Interfaces.Media.Providers;
using App.Application.Interfaces.Settings;
using App.Application.Interfaces.Media;
using App.Domain.Entities;
using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Settings;

public class StorageProviderResolverTests
{
    private readonly IServiceProvider _mockServiceProvider;
    private readonly IConfiguration _mockConfiguration;
    private readonly ISystemSettingsService _mockSettingsService;
    private readonly StorageProviderResolver _resolver;

    public StorageProviderResolverTests()
    {
        // GetRequiredKeyedService requires the provider to implement IKeyedServiceProvider
        _mockServiceProvider = Substitute.For<IServiceProvider, IKeyedServiceProvider>();
        _mockConfiguration = Substitute.For<IConfiguration>();
        _mockSettingsService = Substitute.For<ISystemSettingsService>();

        _resolver = new StorageProviderResolver(_mockServiceProvider, _mockConfiguration, _mockSettingsService);
    }

    [Fact]
    public async Task GetActiveProviderAsync_ReturnsDbSetting_WhenConfigured()
    {
        // Arrange
        _mockSettingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider)
            .Returns(StorageProviderNames.Azure);

        var mockAzureProvider = Substitute.For<IStorageProvider>();

        // CHANGED: Mock GetRequiredKeyedService instead of GetKeyedService
        ((IKeyedServiceProvider)_mockServiceProvider)
            .GetRequiredKeyedService(typeof(IStorageProvider), StorageProviderNames.Azure)
            .Returns(mockAzureProvider);

        // Act
        var result = await _resolver.GetActiveProviderAsync();

        // Assert
        result.Should().Be(mockAzureProvider);
        await _mockSettingsService.Received(1).GetValueAsync(StorageProviderNames.SettingKeyActiveProvider);
    }

    [Fact]
    public async Task GetActiveProviderAsync_ReturnsFallback_WhenDbSettingIsEmpty()
    {
        // Arrange
        _mockSettingsService.GetValueAsync(StorageProviderNames.SettingKeyActiveProvider)
            .Returns(string.Empty);

        // Setup IConfiguration mock (it uses GetSection internally for GetValue)
        var mockSection = Substitute.For<IConfigurationSection>();
        mockSection.Value.Returns(StorageProviderNames.Local);
        _mockConfiguration.GetSection("MediaSettings:ActiveProvider").Returns(mockSection);

        var mockLocalProvider = Substitute.For<IStorageProvider>();

        // CHANGED: Mock GetRequiredKeyedService instead of GetKeyedService
        ((IKeyedServiceProvider)_mockServiceProvider)
            .GetRequiredKeyedService(typeof(IStorageProvider), StorageProviderNames.Local)
            .Returns(mockLocalProvider);

        // Act
        var result = await _resolver.GetActiveProviderAsync();

        // Assert
        result.Should().Be(mockLocalProvider);
    }

    [Theory]
    [InlineData("azure", StorageProviderNames.Azure)]
    [InlineData("s3", StorageProviderNames.S3)]
    [InlineData("cloudflare", StorageProviderNames.S3)]
    [InlineData("unknown_provider", StorageProviderNames.Local)]
    public void GetProvider_ResolvesCorrectKeyedService(string inputName, string expectedKey)
    {
        // Arrange
        var mockExpectedProvider = Substitute.For<IStorageProvider>();

        // CHANGED: Mock GetRequiredKeyedService instead of GetKeyedService
        ((IKeyedServiceProvider)_mockServiceProvider)
            .GetRequiredKeyedService(typeof(IStorageProvider), expectedKey)
            .Returns(mockExpectedProvider);

        // Act
        var result = _resolver.GetProvider(inputName);

        // Assert
        result.Should().Be(mockExpectedProvider);
    }
}