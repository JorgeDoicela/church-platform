using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Broadcasting.Services;

public interface ILiveBroadcastService
{
    Task<Result<IReadOnlyList<LiveBroadcastDto>>> ListByMinistryAsync(Guid ministryId, BroadcastStatus? status, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> GetByIdAsync(Guid ministryId, Guid broadcastId, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> CreateAsync(Guid ministryId, CreateBroadcastRequest request, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> UpdateAsync(Guid ministryId, Guid broadcastId, UpdateBroadcastRequest request, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> UpsertPlatformLinkAsync(Guid ministryId, Guid broadcastId, UpsertPlatformLinkRequest request, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> RemovePlatformLinkAsync(Guid ministryId, Guid broadcastId, LivePlatform platform, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> ScheduleAsync(Guid ministryId, Guid broadcastId, ScheduleBroadcastRequest request, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> GoLiveAsync(Guid ministryId, Guid broadcastId, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> EndAsync(Guid ministryId, Guid broadcastId, CancellationToken cancellationToken = default);
    Task<Result<LiveBroadcastDto>> ArchiveAsync(Guid ministryId, Guid broadcastId, CancellationToken cancellationToken = default);
    Task<Result> DeleteAsync(Guid ministryId, Guid broadcastId, CancellationToken cancellationToken = default);
    Task<Result<ResolveBroadcastUrlResponse>> ResolveUrlAsync(ResolveBroadcastUrlRequest request, CancellationToken cancellationToken = default);

    Task<Result<PublicActiveBroadcastResponse>> GetPublicActiveAsync(CancellationToken cancellationToken = default);
    Task<Result<PublicArchiveResponse>> ListPublicArchiveAsync(string? series, string? speaker, string? search, int page, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PublicBroadcastDto>> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default);
}

public sealed class LiveBroadcastService(
    ILiveBroadcastRepository broadcastRepository,
    ILivePlatformMetadataProvider metadataProvider,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider) : ILiveBroadcastService
{
    public async Task<Result<IReadOnlyList<LiveBroadcastDto>>> ListByMinistryAsync(
        Guid ministryId,
        BroadcastStatus? status,
        CancellationToken cancellationToken = default)
    {
        var items = await broadcastRepository.ListByMinistryAsync(ministryId, status, cancellationToken);
        return Result.Success<IReadOnlyList<LiveBroadcastDto>>(items.Select(MapToAdminDto).ToArray());
    }

    public async Task<Result<LiveBroadcastDto>> GetByIdAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> CreateAsync(
        Guid ministryId,
        CreateBroadcastRequest request,
        CancellationToken cancellationToken = default)
    {
        var broadcast = LiveBroadcast.Create(
            ministryId,
            request.Title,
            request.Description,
            request.SpeakerName,
            request.SeriesName,
            request.ScriptureReference,
            request.ThumbnailUrl,
            request.ScheduledStartUtc,
            request.PrayerRequestsEnabled,
            request.MediaProjectId,
            request.CustomSlug);

        if (await broadcastRepository.SlugExistsAsync(broadcast.Slug, null, cancellationToken))
        {
            broadcast.EnsureUniqueSlugSuffix(Guid.NewGuid().ToString("N")[..6]);
        }

        if (request.PlatformLinks is { Count: > 0 })
        {
            for (var i = 0; i < request.PlatformLinks.Count; i++)
            {
                var linkReq = request.PlatformLinks[i];
                var parsedUrl = BroadcastUrl.Parse(linkReq.Url, linkReq.ExpectedPlatform);
                broadcast.UpsertPlatformLink(parsedUrl, linkReq.IsPrimary, linkReq.ChatEnabled, linkReq.DisplayOrder > 0 ? linkReq.DisplayOrder : i);
            }
        }

        await broadcastRepository.AddAsync(broadcast, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> UpdateAsync(
        Guid ministryId,
        Guid broadcastId,
        UpdateBroadcastRequest request,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        broadcast.UpdateDetails(
            request.Title,
            request.Description,
            request.SpeakerName,
            request.SeriesName,
            request.ScriptureReference,
            request.SermonNotesMarkdown,
            request.ThumbnailUrl,
            request.ScheduledStartUtc,
            request.PrayerRequestsEnabled,
            request.IsFeatured,
            request.MediaProjectId);

        if (request.ChaptersJson is not null)
        {
            broadcast.UpdateChaptersJson(request.ChaptersJson);
        }

        if (request.CtasJson is not null)
        {
            broadcast.UpdateCtasJson(request.CtasJson);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> UpsertPlatformLinkAsync(
        Guid ministryId,
        Guid broadcastId,
        UpsertPlatformLinkRequest request,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        var parsedUrl = BroadcastUrl.Parse(request.Url, request.ExpectedPlatform);
        broadcast.UpsertPlatformLink(parsedUrl, request.IsPrimary, request.ChatEnabled, request.DisplayOrder);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> RemovePlatformLinkAsync(
        Guid ministryId,
        Guid broadcastId,
        LivePlatform platform,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        if (!broadcast.RemovePlatformLink(platform))
        {
            return Error.NotFound("Broadcasting.PlatformLink.NotFound", $"No se encontró un enlace de plataforma para '{platform}'.");
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> ScheduleAsync(
        Guid ministryId,
        Guid broadcastId,
        ScheduleBroadcastRequest request,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        broadcast.Schedule(request.ScheduledStartUtc);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> GoLiveAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        broadcast.GoLive(dateTimeProvider.UtcNow);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> EndAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        broadcast.End(dateTimeProvider.UtcNow);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result<LiveBroadcastDto>> ArchiveAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        broadcast.Archive();
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(broadcast);
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo."));
        }

        if (broadcast.Status == BroadcastStatus.Live)
        {
            return Result.Failure(Error.Conflict("Broadcasting.CannotDeleteLive", "Finaliza la transmisión en vivo antes de eliminarla."));
        }

        broadcastRepository.Remove(broadcast);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<ResolveBroadcastUrlResponse>> ResolveUrlAsync(
        ResolveBroadcastUrlRequest request,
        CancellationToken cancellationToken = default)
    {
        var resolved = await metadataProvider.ResolveAsync(request.Url, request.ExpectedPlatform, cancellationToken);
        return new ResolveBroadcastUrlResponse(
            resolved.Platform.ToString(),
            resolved.NormalizedUrl,
            resolved.EmbedUrl,
            resolved.ExternalVideoId,
            resolved.SupportsEmbed,
            resolved.SupportsLiveChat,
            resolved.SuggestedTitle,
            resolved.SuggestedAuthor,
            resolved.SuggestedThumbnailUrl);
    }

    public async Task<Result<PublicActiveBroadcastResponse>> GetPublicActiveAsync(CancellationToken cancellationToken = default)
    {
        var activeLive = await broadcastRepository.GetActiveLivePublicAsync(cancellationToken);
        var nextScheduled = await broadcastRepository.GetNextScheduledPublicAsync(dateTimeProvider.UtcNow, cancellationToken);
        var latestReplay = await broadcastRepository.GetLatestEndedPublicAsync(cancellationToken);

        return new PublicActiveBroadcastResponse(
            HasLiveNow: activeLive is not null,
            ActiveLive: activeLive is not null ? MapToPublicDto(activeLive) : null,
            NextScheduled: nextScheduled is not null ? MapToPublicDto(nextScheduled) : null,
            LatestReplay: latestReplay is not null ? MapToPublicDto(latestReplay) : null);
    }

    public async Task<Result<PublicArchiveResponse>> ListPublicArchiveAsync(
        string? series,
        string? speaker,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var normalizedPage = Math.Max(1, page);
        var normalizedPageSize = Math.Clamp(pageSize, 1, 50);

        var (items, totalCount) = await broadcastRepository.ListPublicArchiveAsync(
            series,
            speaker,
            search,
            normalizedPage,
            normalizedPageSize,
            cancellationToken);

        return new PublicArchiveResponse(
            items.Select(MapToPublicDto).ToArray(),
            totalCount,
            normalizedPage,
            normalizedPageSize);
    }

    public async Task<Result<PublicBroadcastDto>> GetPublicBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return Error.Validation("Broadcasting.InvalidSlug", "El identificador (slug) de la transmisión es obligatorio.");
        }

        var broadcast = await broadcastRepository.GetBySlugAsync(slug.Trim().ToLowerInvariant(), cancellationToken);
        if (broadcast is null || broadcast.Status == BroadcastStatus.Draft)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión.");
        }

        return MapToPublicDto(broadcast);
    }

    private static LiveBroadcastDto MapToAdminDto(LiveBroadcast b) => new(
        b.Id,
        b.MinistryId,
        b.MediaProjectId,
        b.Slug,
        b.Title,
        b.Description,
        b.SpeakerName,
        b.SeriesName,
        b.ScriptureReference,
        b.SermonNotesMarkdown,
        b.ThumbnailUrl,
        b.Status.ToString(),
        b.IsFeatured,
        b.PrayerRequestsEnabled,
        b.ScheduledStartUtc,
        b.ActualStartUtc,
        b.EndedAtUtc,
        b.ChaptersJson,
        b.CtasJson,
        b.CreatedAtUtc,
        b.PlatformLinks
            .OrderBy(l => l.DisplayOrder)
            .Select(MapLinkDto)
            .ToArray());

    private static PublicBroadcastDto MapToPublicDto(LiveBroadcast b) => new(
        b.Id,
        b.Slug,
        b.Title,
        b.Description,
        b.SpeakerName,
        b.SeriesName,
        b.ScriptureReference,
        b.SermonNotesMarkdown,
        b.ThumbnailUrl,
        b.Status.ToString(),
        b.IsFeatured,
        b.PrayerRequestsEnabled,
        b.ScheduledStartUtc,
        b.ActualStartUtc,
        b.EndedAtUtc,
        b.ChaptersJson,
        b.CtasJson,
        b.PlatformLinks
            .Where(l => l.IsActive)
            .OrderBy(l => l.DisplayOrder)
            .Select(MapLinkDto)
            .ToArray());

    private static BroadcastPlatformLinkDto MapLinkDto(BroadcastPlatformLink l) => new(
        l.Id,
        l.Platform.ToString(),
        l.OriginalUrl,
        l.EmbedUrl,
        l.ExternalVideoId,
        l.SupportsEmbed,
        l.IsPrimary,
        l.ChatEnabled,
        l.DisplayOrder,
        l.IsActive);
}
