using App.Infrastructure.Services.Email;
using FluentAssertions;
using Microsoft.Extensions.Configuration;
using NSubstitute;
using System;
using System.Net.Sockets;
using System.Threading.Tasks;
using Xunit;

namespace App.Tests.Infrastructure.Services
{
    public class SmtpEmailServiceTests
    {
        [Fact]
        public async Task SendEmailAsync_WithMissingHostConfig_ShouldThrowArgumentException()
        {
            // Arrange
            var configMock = Substitute.For<IConfiguration>();

            // Explicitly leaving "EmailSettings:Host" null
            configMock["EmailSettings:Port"].Returns("587");
            configMock["EmailSettings:FromEmail"].Returns("test@App.com");

            var service = new SmtpEmailService(configMock);

            // Act
            Func<Task> action = async () => await service.SendEmailAsync("test@user.com", "Test", "Body");

            // Assert
            // MailKit's ConnectAsync method throws an ArgumentException if the host string is null or empty.
            await action.Should().ThrowAsync<ArgumentException>()
                .WithMessage("*host*");
        }

        [Fact]
        public async Task SendEmailAsync_WithValidConfig_ShouldAttemptNetworkDispatch_AndThrowSocketException()
        {
            // Arrange
            var configMock = Substitute.For<IConfiguration>();
            configMock["EmailSettings:Host"].Returns("invalid-test-host.local");
            configMock["EmailSettings:Port"].Returns("587");
            configMock["EmailSettings:Username"].Returns("user");
            configMock["EmailSettings:Password"].Returns("pass");
            configMock["EmailSettings:FromEmail"].Returns("noreply@test.com");

            var service = new SmtpEmailService(configMock);

            // Act
            Func<Task> action = async () => await service.SendEmailAsync("test@user.com", "Test", "Body");

            // Assert
            // Because we provided a fake host, we EXPECT a SocketException (No such host is known), 
            // proving that MailKit successfully built the MimeMessage, configured TLS, and attempted to connect to the network.
            await action.Should().ThrowAsync<SocketException>();
        }
    }
}