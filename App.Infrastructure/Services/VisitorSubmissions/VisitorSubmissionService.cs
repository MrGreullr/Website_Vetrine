using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using App.Application.Common.Models;
using App.Application.DTOs.Notifications;
using App.Application.DTOs.VisitorSubmissions;
using App.Application.Interfaces.Auth;
using App.Application.Interfaces.Media;
using App.Application.Interfaces.Notification;
using App.Application.Interfaces.Repositories;
using App.Application.Interfaces.VisitorSubmissions;
using App.Domain.Entities;
using App.Domain.Entities.Notifications;
using App.Domain.Enums;

namespace App.Infrastructure.Services.VisitorSubmissions
{
    public class VisitorSubmissionService : IVisitorSubmissionService
    {
        private const string ModuleContextName = "VisitorSubmissions";

        private readonly IRepository<VisitorSubmission> _repository;
        private readonly IRepository<VisitorSubmissionMediaAsset> _mediaAttachmentRepository;
        private readonly IRepository<MediaAsset> _mediaAssetRepository;
        private readonly INotificationService _notificationService;
        private readonly IUserService _userService;
        private readonly IMediaCommandService _mediaService;

        public VisitorSubmissionService(
            IRepository<VisitorSubmission> repository,
            IRepository<VisitorSubmissionMediaAsset> mediaAttachmentRepository,
            IRepository<MediaAsset> mediaAssetRepository,
            INotificationService notificationService,
            IUserService userService,
            IMediaCommandService mediaService)
        {
            _repository = repository;
            _mediaAttachmentRepository = mediaAttachmentRepository;
            _mediaAssetRepository = mediaAssetRepository;
            _notificationService = notificationService;
            _userService = userService;
            _mediaService = mediaService;
        }

        public async Task<VisitorSubmissionDto> CreateSubmissionAsync(
            CreateVisitorSubmissionDto dto,
            string? ipAddress,
            string? userAgent,
            CancellationToken cancellationToken = default)
        {
            // 1. Length validations to prevent DB 500s
            if (string.IsNullOrWhiteSpace(dto.FullName) || dto.FullName.Length > 150)
                throw new ArgumentException("Full name is required and cannot exceed 150 characters.", nameof(dto.FullName));

            if (string.IsNullOrWhiteSpace(dto.Phone) || dto.Phone.Length > 30)
                throw new ArgumentException("Phone number is required and cannot exceed 30 characters.", nameof(dto.Phone));

            if (dto.Message?.Length > 2000)
                throw new ArgumentException("Message cannot exceed 2000 characters.", nameof(dto.Message));

            if (dto.Email?.Length > 100)
                throw new ArgumentException("Email cannot exceed 100 characters.", nameof(dto.Email));

            if (dto.BuildingName?.Length > 100)
                throw new ArgumentException("Building name cannot exceed 100 characters.", nameof(dto.BuildingName));

            if (dto.TypologyInterest?.Length > 100)
                throw new ArgumentException("Typology interest cannot exceed 100 characters.", nameof(dto.TypologyInterest));

            // 2. Enum validation and Type-specific business logic
            switch (dto.Type)
            {
                case SubmissionType.PrivateTour:
                    if (!dto.PreferredDate.HasValue)
                        throw new ArgumentException("A preferred date is required for private tours.", nameof(dto.PreferredDate));

                    var today = DateOnly.FromDateTime(DateTime.UtcNow);
                    if (dto.PreferredDate.Value < today)
                        throw new ArgumentException("Preferred date for private tour cannot be in the past.", nameof(dto.PreferredDate));
                    break;

                case SubmissionType.GeneralInquiry:
                case SubmissionType.Partnership:
                case SubmissionType.JobApplication:
                    // Valid types, no additional validation required yet.
                    break;

                default:
                    throw new ArgumentException("Invalid submission type.", nameof(dto.Type));
            }

            // 3. Entity creation
            var entity = new VisitorSubmission
            {
                Id = Guid.NewGuid(),
                FullName = dto.FullName.Trim(),
                Phone = dto.Phone.Trim(),
                Email = dto.Email?.Trim(),
                BuildingName = dto.BuildingName?.Trim(),
                TypologyInterest = dto.TypologyInterest?.Trim(),
                Message = dto.Message?.Trim(),
                Type = dto.Type,
                PreferredDate = dto.PreferredDate,
                PreferredTimeSlot = dto.PreferredTimeSlot,
                Status = SubmissionStatus.Pending,
                IsRead = false,
                IpAddress = ipAddress,
                UserAgent = userAgent,
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(entity, cancellationToken);

            // 4. Secure Media attachment linking
            var sanitizedMediaIds = dto.MediaAssetIds?
                .Where(id => id != Guid.Empty)
                .Distinct()
                .ToList();

            if (sanitizedMediaIds != null && sanitizedMediaIds.Any())
            {
                var validMediaAssets = await _mediaAssetRepository.AsQueryable(asNoTracking: true)
                    .Where(m => sanitizedMediaIds.Contains(m.Id)
                                && m.IsActive
                                && m.ModuleContext == "VisitorSubmissions")
                    .Select(m => m.Id)
                    .ToListAsync(cancellationToken);

                if (validMediaAssets.Count != sanitizedMediaIds.Count)
                    throw new ArgumentException("One or more provided media attachments are invalid or expired.", nameof(dto.MediaAssetIds));

                var alreadyAttached = await _mediaAttachmentRepository.AsQueryable(asNoTracking: true)
                    .Where(a => a.MediaAssetId.HasValue && sanitizedMediaIds.Contains(a.MediaAssetId.Value))
                    .AnyAsync(cancellationToken);

                if (alreadyAttached)
                    throw new InvalidOperationException("One or more media assets are already attached to another submission.");

                int order = 0;
                foreach (var mediaId in sanitizedMediaIds)
                {
                    var attachment = new VisitorSubmissionMediaAsset
                    {
                        Id = Guid.NewGuid(),
                        VisitorSubmissionId = entity.Id,
                        MediaAssetId = mediaId,
                        DisplayOrder = order++
                    };
                    await _mediaAttachmentRepository.AddAsync(attachment, cancellationToken);
                }
            }

            await _repository.SaveChangesAsync(cancellationToken);
            await NotifyAdminUsersAsync(entity, cancellationToken);

            return (await GetByIdAsync(entity.Id, cancellationToken))!;
        }

        public async Task DeleteMediaAsync(Guid mediaId, CancellationToken ct = default)
        {
            var isAttached = await _mediaAttachmentRepository.AsQueryable(asNoTracking: true)
                .AnyAsync(x => x.MediaAssetId == mediaId, ct);

            if (isAttached)
            {
                throw new InvalidOperationException("Media is attached to a submission and cannot be deleted.");
            }

            var media = await _mediaAssetRepository.AsQueryable(asNoTracking: true)
                .FirstOrDefaultAsync(m => m.Id == mediaId, ct);

            if (media == null) return;

            if (media.ModuleContext != ModuleContextName)
            {
                throw new UnauthorizedAccessException($"Cannot delete media outside the {ModuleContextName} context.");
            }

            await _mediaService.DeleteFileAsync(mediaId, ct);
        }

        public async Task<VisitorSubmissionDto?> UpdateStatusAsync(
    Guid id,
    UpdateSubmissionStatusDto dto,
    CancellationToken cancellationToken = default)
        {
            var entity = await _repository.AsQueryable(asNoTracking: false)
                .Include(x => x.MediaAssets)
                    .ThenInclude(ma => ma.MediaAsset)
                .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

            if (entity == null) return null;

            // Strict Status Transition Logic mapping to your exact enum
            if (dto.Status.HasValue && dto.Status.Value != entity.Status)
            {
                var isValidTransition = (entity.Status, dto.Status.Value) switch
                {
                    // From Pending
                    (SubmissionStatus.Pending, SubmissionStatus.Contacted) => true,
                    (SubmissionStatus.Pending, SubmissionStatus.Scheduled) => true,
                    (SubmissionStatus.Pending, SubmissionStatus.Completed) => true,
                    (SubmissionStatus.Pending, SubmissionStatus.Archived) => true, // Archiving spam/junk directly

                    // From Contacted
                    (SubmissionStatus.Contacted, SubmissionStatus.Scheduled) => true,
                    (SubmissionStatus.Contacted, SubmissionStatus.Completed) => true,
                    (SubmissionStatus.Contacted, SubmissionStatus.Archived) => true,

                    // From Scheduled
                    (SubmissionStatus.Scheduled, SubmissionStatus.Completed) => true,
                    (SubmissionStatus.Scheduled, SubmissionStatus.Contacted) => true, // Fallback if meeting falls through
                    (SubmissionStatus.Scheduled, SubmissionStatus.Archived) => true,

                    // From Completed
                    (SubmissionStatus.Completed, SubmissionStatus.Archived) => true,

                    // From Archived (Restore)
                    (SubmissionStatus.Archived, SubmissionStatus.Pending) => true,

                    _ => false
                };

                if (!isValidTransition)
                {
                    throw new InvalidOperationException($"Cannot transition submission status from {entity.Status} to {dto.Status.Value}.");
                }

                entity.Status = dto.Status.Value;
            }

            if (dto.IsRead.HasValue) entity.IsRead = dto.IsRead.Value;

            if (dto.AdminNotes != null)
            {
                entity.AdminNotes = string.IsNullOrWhiteSpace(dto.AdminNotes) ? null : dto.AdminNotes.Trim();
            }

            if (dto.PreferredDate.HasValue)
            {
                entity.PreferredDate = dto.PreferredDate.Value; 
            }

            if (dto.PreferredTimeSlot != null)
            {
                entity.PreferredTimeSlot = string.IsNullOrWhiteSpace(dto.PreferredTimeSlot) ? null : dto.PreferredTimeSlot.Trim();
            }

            try
            {
                await _repository.UpdateAsync(entity, cancellationToken);
                await _repository.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException ex)
            {
                throw new InvalidOperationException("The record was modified by another user. Please refresh and try again.", ex);
            }

            return MapToDto(entity);
        }

        public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var entity = await _repository.AsQueryable(asNoTracking: false)
                .Include(x => x.MediaAssets)
                .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

            if (entity == null) return false;

            // Delete associated media files from storage via Media Service
            foreach (var attachment in entity.MediaAssets.Where(a => a.MediaAssetId.HasValue))
            {
                try
                {
                    await _mediaService.DeleteFileAsync(attachment.MediaAssetId!.Value, cancellationToken);
                }
                catch
                {
                    // Swallowing individual storage errors to ensure record deletion proceeds
                }
            }

            var result = await _repository.DeleteAsync(id, cancellationToken);
            if (result)
            {
                await _repository.SaveChangesAsync(cancellationToken);
            }
            return result;
        }

        public async Task<VisitorSubmissionDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var entity = await _repository.AsQueryable(asNoTracking: true)
                .Include(x => x.MediaAssets)
                    .ThenInclude(ma => ma.MediaAsset)
                .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

            return entity == null ? null : MapToDto(entity);
        }

        public async Task<PagedResult<VisitorSubmissionDto>> GetPagedAsync(
            VisitorSubmissionPagedRequest request,
            CancellationToken ct = default)
        {
            var page = Math.Max(1, request.Page);
            var pageSize = Math.Clamp(request.PageSize, 1, 100);

            IQueryable<VisitorSubmission> query = _repository.AsQueryable(asNoTracking: true)
                .Include(s => s.MediaAssets)
                    .ThenInclude(ma => ma.MediaAsset);

            if (!string.IsNullOrWhiteSpace(request.SearchTerm))
            {
                var term = request.SearchTerm.ToLower();
                query = query.Where(s =>
                    s.FullName.ToLower().Contains(term) ||
                    s.Phone.ToLower().Contains(term) ||
                    (s.Email != null && s.Email.ToLower().Contains(term)) ||
                    (s.BuildingName != null && s.BuildingName.ToLower().Contains(term)));
            }

            if (request.Status.HasValue) query = query.Where(s => s.Status == request.Status.Value);
            if (request.Type.HasValue) query = query.Where(s => s.Type == request.Type.Value);

            var totalCount = await query.CountAsync(ct);
            var items = await query
                .OrderByDescending(s => s.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct);

            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

            return new PagedResult<VisitorSubmissionDto>
            {
                Items = items.Select(MapToDto).ToList(),
                Page = page,
                PageSize = pageSize,
                TotalCount = totalCount,
                TotalPages = totalPages
            };
        }

        private async Task NotifyAdminUsersAsync(VisitorSubmission entity, CancellationToken cancellationToken)
        {
            var adminUserIds = await _userService.GetUserIdsWithPermissionAsync("Permissions.VisitorSubmissions.View");

            var title = entity.Type == SubmissionType.PrivateTour
                ? "New Private Tour Request"
                : "New Visitor Message";

            var message = $"{entity.FullName} submitted a new {entity.Type} request.";

            foreach (var recipientId in adminUserIds)
            {
                var notificationRequest = new NotificationRequest(
                    RecipientUserId: recipientId,
                    Type: NotificationTypes.VisitorSubmission,
                    Title: title,
                    Message: message,
                    Data: $"{{\"submissionId\":\"{entity.Id}\", \"submissionType\":{(int)entity.Type}, \"link\":\"/visitor-submissions\"}}",
                    ExpiresAt: null
                );

                await _notificationService.NotifyAsync(notificationRequest, cancellationToken);
            }
        }

        private static VisitorSubmissionDto MapToDto(VisitorSubmission entity) => new(
            Id: entity.Id,
            FullName: entity.FullName,
            Phone: entity.Phone,
            Email: entity.Email,
            BuildingName: entity.BuildingName,
            TypologyInterest: entity.TypologyInterest,
            Message: entity.Message,
            Type: entity.Type,
            PreferredDate: entity.PreferredDate,
            PreferredTimeSlot: entity.PreferredTimeSlot,
            Status: entity.Status,
            IsRead: entity.IsRead,
            AdminNotes: entity.AdminNotes,
            CreatedAt: entity.CreatedAt,
            HasAttachments: entity.MediaAssets != null && entity.MediaAssets.Any(ma => ma.MediaAssetId.HasValue),
            MediaAssets: entity.MediaAssets?
                .Where(ma => ma.MediaAssetId.HasValue)
                .Select(ma => new MediaAssetSummaryDto(
                Id: ma.MediaAssetId!.Value,
                FileName: ma.MediaAsset?.OriginalFileName ?? "Document",
                ContentType: ma.MediaAsset?.ContentType
                )).ToList() ?? new List<MediaAssetSummaryDto>()
        );
    }
}