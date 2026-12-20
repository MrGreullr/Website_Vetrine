using System;
using App.Domain.Auditing;

namespace App.Domain.Entities
{
    [Auditable(DisplayName = "Visitor Submission Media Asset", Category = AuditCategory.DataChange)]
    public class VisitorSubmissionMediaAsset : BaseEntity
    {
        public Guid VisitorSubmissionId { get; set; }
        public VisitorSubmission VisitorSubmission { get; set; } = null!;

        public Guid? MediaAssetId { get; set; }
        public MediaAsset? MediaAsset { get; set; }

        public int DisplayOrder { get; set; }
    }
}