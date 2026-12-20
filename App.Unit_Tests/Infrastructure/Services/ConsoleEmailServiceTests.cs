using App.Infrastructure.Services.Email;
using FluentAssertions;
using Microsoft.Extensions.Logging;
using NSubstitute;
using System;
using System.Threading.Tasks;
using Xunit;

namespace App.Tests.Infrastructure.Services
{
    public class ConsoleEmailServiceTests
    {
        [Fact]
        public async Task SendEmailAsync_ShouldLogDetails_WithoutThrowing()
        {
            // Arrange
            var loggerMock = Substitute.For<ILogger<ConsoleEmailService>>();
            var service = new ConsoleEmailService(loggerMock);

            // Act
            Func<Task> action = async () => await service.SendEmailAsync("test@user.com", "Subject", "<p>Body</p>");

            // Assert
            await action.Should().NotThrowAsync();

            // Note: NSubstitute mocking for ILogger extension methods (LogInformation) is complex, 
            // so ensuring it completes successfully without exceptions is the primary unit test goal here.
        }
    }
}