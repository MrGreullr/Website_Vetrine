using System;
using System.Threading;
using System.Threading.Tasks;
using App.Application.Common.Models;
using App.Application.DTOs.VisitorSubmissions;

namespace App.Application.Interfaces.VisitorSubmissions
{
    public interface IVisitorSubmissionService
    {
        Task<VisitorSubmissionDto> CreateSubmissionAsync(CreateVisitorSubmissionDto dto, string? ipAddress, string? userAgent, CancellationToken cancellationToken = default);
        Task<VisitorSubmissionDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

        Task<PagedResult<VisitorSubmissionDto>> GetPagedAsync(VisitorSubmissionPagedRequest request, CancellationToken ct = default);
        Task DeleteMediaAsync(Guid mediaId, CancellationToken ct = default);

        Task<VisitorSubmissionDto?> UpdateStatusAsync(Guid id, UpdateSubmissionStatusDto dto, CancellationToken cancellationToken = default);
        Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    }
}