using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Entities.Notifications
{
    public class Notification : BaseEntity
    {
        public Guid RecipientUserId { get; private set; }
        public string Type { get; private set; } = string.Empty;
        public string Title { get; private set; } = string.Empty;
        public string Message { get; private set; } = string.Empty;
        public string? Data { get; private set; }
        public DateTime? ReadAt { get; private set; }
        public DateTime? ExpiresAt { get; private set; }

        private Notification() { } // EF Core constructor

        public Notification(
            Guid recipientUserId,
            string type,
            string title,
            string message,
            string? data = null,
            DateTime? expiresAt = null)
        {
            RecipientUserId = recipientUserId;
            Type = type;
            Title = title;
            Message = message;
            Data = data;
            ExpiresAt = expiresAt;
        }

        public void MarkAsRead(DateTime readAtUtc)
        {
            ReadAt = readAtUtc;
        }

        public void MarkAsUnread()
        {
            ReadAt = null;
        }
    }
}
