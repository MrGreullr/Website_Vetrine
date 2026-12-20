using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.DTOs.Notifications
{
    public record NotificationRequest(
    Guid RecipientUserId,
    string Type,
    string Title,
    string Message,
    string? Data = null,
    DateTime? ExpiresAt = null);

    public record NotificationDto(
        Guid Id,
        Guid RecipientUserId,
        string Type,
        string Title,
        string Message,
        string? Data,
        DateTime CreatedAt,
        DateTime? ReadAt);
}
