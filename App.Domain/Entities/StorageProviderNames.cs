using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Entities
{
    public static class StorageProviderNames
    {
        public const string Local = "Local";
        public const string Azure = "Azure";
        public const string S3 = "S3";
        public const string SettingKeyActiveProvider = "ActiveMediaProvider";
    }
}
