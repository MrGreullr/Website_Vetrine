using App.Application.Common.Models;
using App.Application.DTOs.Auditing;
using App.Domain.Entities;

namespace App.Application.Interfaces.Auditing
{
    public interface IAuditService
    {
        Task<Dictionary<string, string>> GetAuditableTablesAsync(CancellationToken cancellationToken = default);
        Task<List<AuditTrailDto>> GetEntityHistoryAsync(string tableName, string primaryKey, CancellationToken cancellationToken = default);
        Task<PagedResult<AuditTrailDto>> GetSystemAuditsAsync(AuditFilterDto filter, CancellationToken cancellationToken = default);
        Task<PurgeAuditsPreviewDto> GetPurgePreviewAsync(PurgeAuditsRequest request, CancellationToken cancellationToken = default);
        Task<PurgeAuditsResultDto> PurgeAuditsAsync(PurgeAuditsRequest request, CancellationToken cancellationToken = default);
        Task SealAuditTrailsAsync(IEnumerable<AuditTrail> trails, CancellationToken cancellationToken = default);
        Task<DataLedgerVerificationDto> VerifyDataLedgerIntegrityAsync(CancellationToken cancellationToken = default);
    }
}
