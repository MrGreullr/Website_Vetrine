using System;
using System.Collections.Generic;
using System.Linq;

namespace App.Application.DTOs.Settings
{
    public static class SupportedLanguages
    {
        public static readonly string[] All = { "en", "fr", "ar" };

        public static string Normalize(string? lang, string fallback = "en")
        {
            if (string.IsNullOrWhiteSpace(lang)) return fallback;
            var code = lang.Trim().Split('-', '_')[0].ToLowerInvariant();
            return Array.Exists(All, l => l == code) ? code : fallback;
        }

        public static List<string> ParseEnabled(string? rawCsvOrJson)
        {
            if (string.IsNullOrWhiteSpace(rawCsvOrJson))
                return new List<string>(All);

            var trimmed = rawCsvOrJson.Trim();
            IEnumerable<string> tokens;
            if (trimmed.StartsWith('['))
            {
                try
                {
                    var parsed = System.Text.Json.JsonSerializer.Deserialize<List<string>>(trimmed);
                    tokens = parsed ?? Enumerable.Empty<string>();
                }
                catch
                {
                    tokens = Enumerable.Empty<string>();
                }
            }
            else
            {
                tokens = trimmed.Split(new[] { ',', ';', ' ' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            }

            var result = tokens
                .Select(t => t.Trim().ToLowerInvariant())
                .Where(t => Array.Exists(All, a => a == t))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            return result.Count > 0 ? result : new List<string>(All);
        }
    }

    public record ThemeSettingsDto(
        string ActivePreset = "onyx",
        string DefaultMode = "dark",
        string PrimaryColor = "#D4AF37",
        string SecondaryColor = "#0EA5E9",
        string FontFamily = "Figtree",
        string? BackgroundColor = null,
        string? CardColor = null,
        string? TextColor = null,
        string? BorderColor = null,
        string? HighlightColor = null,
        string ShadowStyle = "layered",
        string? ShadowGlow = null,
        string Radius = "0.75rem"
    );

    public record CompanyProfileDto(
        string CompanyName = "Enterprise Platform",
        string TradeName = "Enterprise",
        string LegalForm = "SPA",
        string Rc = "16/00-0984120B22",
        string Nif = "002216098412085",
        string Nis = "092216010045231",
        string ArticleImposition = "16010034891",
        string Address = "100 Enterprise Way, Suite 500, Technology Park",
        string PostalCode = "16311",
        string Telephone = "+1 (555) 000-0000",
        string Email = "contact@example.com",
        string Website = "https://example.com",
        string LogoUrl = "/logo.svg",
        Guid? LogoMediaAssetId = null,
        string? LogoVariantsJson = null
    );

    public record RegionalSettingsDto(
        string Language = "en",
        string Currency = "DZD",
        string CurrencyDisplay = "code",
        string DateFormat = "DD/MM/YYYY",
        string TimeFormat = "24h",
        string Timezone = "Africa/Algiers (GMT+1)",
        int FirstDayOfWeek = 0,
        List<string>? EnabledLanguages = null
    );

    public record SecurityPoliciesDto(
        int SessionTimeoutMinutes = 30,
        int PasswordExpiryDays = 90,
        bool EnforceMfa = false,
        int MaxFailedAttempts = 5,
        string IpWhitelist = "",
        bool AllowPublicRegistrations = false
    );

    public record NotificationSettingsDto(
        bool EmailNotifications = true,
        string SmtpHost = "smtp.example.com",
        int SmtpPort = 587,
        string SmtpUser = "notifications@example.com",
        string SmtpSenderName = "Enterprise Notifications",
        bool EnableSms = false,
        bool NotifyOnInquiry = true,
        bool NotifyOnSecurityAlert = true
    );

    public record PublicSiteConfigDto(
        ThemeSettingsDto Theme,
        CompanyProfileDto Company,
        RegionalSettingsDto Regional,
        Dictionary<string, string> HomeContent
    );
}
