using App.Application.Interfaces.Email;
using Microsoft.Extensions.Logging;
using System.Threading.Tasks;

namespace App.Infrastructure.Services.Email
{
    /// <summary>
    /// A development-only email service that dumps emails into the server console.
    /// Prevents the need for real SMTP credentials during local testing.
    /// </summary>
    public class ConsoleEmailService : IEmailService
    {
        private readonly ILogger<ConsoleEmailService> _logger;

        public ConsoleEmailService(ILogger<ConsoleEmailService> logger)
        {
            _logger = logger;
        }

        public Task SendEmailAsync(string toEmail, string subject, string htmlBody)
        {
            _logger.LogInformation("========== MOCK EMAIL SENT ==========");
            _logger.LogInformation("TO: {To}", toEmail);
            _logger.LogInformation("SUBJECT: {Subject}", subject);
            _logger.LogInformation("BODY: \n{Body}", htmlBody);
            _logger.LogInformation("=====================================");

            return Task.CompletedTask;
        }
    }
}