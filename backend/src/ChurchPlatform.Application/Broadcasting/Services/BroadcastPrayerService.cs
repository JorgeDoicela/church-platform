using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Broadcasting.Services;

public interface IBroadcastPrayerService
{
    Task<Result> SubmitPublicPrayerAsync(Guid broadcastId, SubmitPrayerRequestRequest request, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<BroadcastPrayerRequestDto>>> ListByMinistryAsync(Guid ministryId, Guid? broadcastId, PrayerRequestStatus? status, CancellationToken cancellationToken = default);
    Task<Result<BroadcastPrayerRequestDto>> UpdateStatusAsync(Guid ministryId, Guid prayerId, UpdatePrayerRequestStatusRequest request, CancellationToken cancellationToken = default);
}

public sealed class BroadcastPrayerService(
    ILiveBroadcastRepository broadcastRepository,
    IBroadcastPrayerRepository prayerRepository,
    ICurrentUserService currentUserService,
    IDateTimeProvider dateTimeProvider,
    IUnitOfWork unitOfWork) : IBroadcastPrayerService
{
    public async Task<Result> SubmitPublicPrayerAsync(
        Guid broadcastId,
        SubmitPrayerRequestRequest request,
        CancellationToken cancellationToken = default)
    {
        // Honeypot field: silently accept bot submissions without storing them
        if (!string.IsNullOrWhiteSpace(request.Website))
        {
            return Result.Success();
        }

        var broadcast = await broadcastRepository.GetEngagementTargetAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.Status == BroadcastStatus.Draft)
        {
            return Result.Failure(Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión."));
        }

        if (!broadcast.PrayerRequestsEnabled)
        {
            return Result.Failure(Error.Validation("Broadcasting.PrayersDisabled", "Las peticiones de oración están deshabilitadas para esta transmisión."));
        }

        var prayer = BroadcastPrayerRequest.Create(
            broadcastId,
            request.RequesterName,
            request.IsAnonymous,
            request.RequestText,
            request.ContactInfo);

        await prayerRepository.AddAsync(prayer, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<BroadcastPrayerRequestDto>>> ListByMinistryAsync(
        Guid ministryId,
        Guid? broadcastId,
        PrayerRequestStatus? status,
        CancellationToken cancellationToken = default)
    {
        var items = await prayerRepository.ListByMinistryAsync(ministryId, broadcastId, status, cancellationToken);
        return Result.Success<IReadOnlyList<BroadcastPrayerRequestDto>>(items.Select(MapToDto).ToArray());
    }

    public async Task<Result<BroadcastPrayerRequestDto>> UpdateStatusAsync(
        Guid ministryId,
        Guid prayerId,
        UpdatePrayerRequestStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var prayer = await prayerRepository.GetByIdAsync(prayerId, cancellationToken);
        if (prayer is null || prayer.Broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.Prayer.NotFound", "No se encontró la petición de oración.");
        }

        prayer.UpdateStatus(request.Status, currentUserService.UserId, dateTimeProvider.UtcNow);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(prayer);
    }

    private static BroadcastPrayerRequestDto MapToDto(BroadcastPrayerRequest p) => new(
        p.Id,
        p.BroadcastId,
        p.Broadcast?.Title ?? string.Empty,
        p.RequesterName,
        p.IsAnonymous,
        p.RequestText,
        p.ContactInfo,
        p.Status.ToString(),
        p.CreatedAtUtc,
        p.ReviewedAtUtc);
}
