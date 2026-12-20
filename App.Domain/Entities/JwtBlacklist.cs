using System;
using System.Collections.Generic;
using System.Text;

namespace App.Domain.Entities
{
    public class JwtBlacklist : BaseEntity
    {
        public string TokenId { get; set; } = string.Empty; // This will store the 'jti' claim
        public DateTime ExpiryDate { get; set; }
    }
}
