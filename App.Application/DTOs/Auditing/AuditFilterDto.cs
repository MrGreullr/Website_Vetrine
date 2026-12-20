using System;
using System.ComponentModel.DataAnnotations;

namespace App.Application.DTOs.Auditing
{
    public class AuditFilterDto
    {
        [MaxLength(100)]
        public string? TableName { get; set; }

        [MaxLength(100)]
        public string? PrimaryKey { get; set; }

        [MaxLength(50)]
        public string? Action { get; set; }

        public DateTime? StartDate { get; set; }

        public DateTime? EndDate { get; set; }

        [MaxLength(256)]
        public string? UserEmail { get; set; }

        [Range(1, int.MaxValue)]
        public int PageNumber { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 50;
    }
}