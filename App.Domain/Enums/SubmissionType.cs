using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Enums
{
    public enum SubmissionType
    {
        GeneralInquiry = 0,
        ScheduleAppointment = 1,
        PrivateTour = 1, // Legacy alias
        Partnership = 2,
        JobApplication = 3
    }
}
