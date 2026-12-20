using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Constants
{
    public static class AuditConstants
    {
        public static readonly HashSet<string> SensitiveFields = new(StringComparer.OrdinalIgnoreCase)
        {
            "Password", "CurrentPassword", "NewPassword", "PasswordHash",
            "SecurityStamp", "ConcurrencyStamp", "TwoFactorCode", "TwoFactorToken",
            "AuthenticatorKey", "RecoveryCodes", "SharedKey",
            "SecretKey", "ApiKey", "Token", "RefreshToken", "Salt",
            "CreatedBy", "CreatedAt", "LastModifiedBy", "LastModifiedAt",
            "FilePath", "PhysicalPath", "StoragePath", "ServerPath",
            "DirectoryPath", "TempPath", "StorageKey", "InternalFileName"
        };
    }
}
