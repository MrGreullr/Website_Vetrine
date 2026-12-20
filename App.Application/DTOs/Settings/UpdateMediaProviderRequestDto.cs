using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.DTOs.Settings
{
    public record UpdateMediaProviderRequest(
        string ProviderName,
        string? AzureConnectionString = null,
        string? AzureContainerName = null,
        string? S3AccessKey = null,
        string? S3SecretKey = null,
        string? S3BucketName = null,
        string? S3Region = null,
        string? S3ServiceUrl = null
    );

    public record TestMediaProviderRequest(
        string ProviderName,
        string? AzureConnectionString = null,
        string? AzureContainerName = null,
        string? S3AccessKey = null,
        string? S3SecretKey = null,
        string? S3BucketName = null,
        string? S3Region = null,
        string? S3ServiceUrl = null
    );
}
