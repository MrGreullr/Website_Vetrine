namespace App.Application.DTOs.Auth
{
    public class AuthResponseDto
    {
        public Guid? UserId { get; init; }
        public string? Token { get; init; }
        public required string Email { get; init; }
        public required string FirstName { get; init; }
        public required string LastName { get; init; }
        public required bool IsSuccess { get; init; }
        public bool RequiresTwoFactor { get; init; } = false;
        public bool RequiresTwoFactorSetup { get; init; } = false;
        public string? TwoFactorToken { get; init; }
        public IList<string> Roles { get; set; } = new List<string>();
        public IList<string> Permissions { get; set; } = new List<string>();
    }
}
