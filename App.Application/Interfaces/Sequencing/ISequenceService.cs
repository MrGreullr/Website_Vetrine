using System;
using System.Collections.Generic;
using System.Text;

namespace App.Application.Interfaces.Sequencing
{
    public interface ISequenceService
    {
        // Example: GenerateNextIdAsync("EMP", 2026, 5) => returns "EMP-2026-00001"
        Task<string> GenerateNextIdAsync(string prefix, int year, int padding = 5);
    }
}
