using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Entities
{
    public class DocumentSequence : BaseEntity
    {
        public string DocumentType { get; set; } = string.Empty;
        public string Prefix { get; set; } = string.Empty; // e.g., "INV", "EMP"
        public int Year { get; set; } // e.g., 2026 (Allows resetting numbers yearly)
        public int CurrentSequence { get; set; }
    }
}
