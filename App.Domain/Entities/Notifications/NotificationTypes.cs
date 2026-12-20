using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Entities.Notifications
{
    public static class NotificationTypes
    {
        public const string LeaveApproved = "leave.approved";
        public const string LeaveRejected = "leave.rejected";
        public const string NewMessage = "message.created";
        public const string SystemAlert = "system.alert";
        public const string VisitorSubmission = "system.visitor_submission";
    }
}
