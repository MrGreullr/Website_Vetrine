using System.Threading.Tasks;
namespace App.Application.Interfaces.Email
{
    /// <summary>
    /// Agnostic interface for sending emails. 
    /// The application layer does not care if this uses SMTP, SendGrid, or a mock console logger.
    /// </summary>
    public interface IEmailService
    {
        Task SendEmailAsync(string toEmail, string subject, string htmlBody);
    }
}
