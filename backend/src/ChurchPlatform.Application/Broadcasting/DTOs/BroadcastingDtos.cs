using ChurchPlatform.Domain.Broadcasting;

namespace ChurchPlatform.Application.Broadcasting.DTOs;

public sealed record BroadcastPlatformLinkDto(
    Guid Id,
    string Platform,
    string OriginalUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    bool SupportsEmbed,
    bool IsPrimary,
    bool ChatEnabled,
    int DisplayOrder,
    bool IsActive);

public sealed record LiveBroadcastDto(
    Guid Id,
    Guid MinistryId,
    Guid? MediaProjectId,
    string Slug,
    string Title,
    string Description,
    string SpeakerName,
    string SeriesName,
    string ScriptureReference,
    string SermonNotesMarkdown,
    string? ThumbnailUrl,
    string Status,
    bool IsFeatured,
    bool PrayerRequestsEnabled,
    DateTimeOffset? ScheduledStartUtc,
    DateTimeOffset? ActualStartUtc,
    DateTimeOffset? EndedAtUtc,
    string ChaptersJson,
    string CtasJson,
    DateTimeOffset CreatedAtUtc,
    IReadOnlyList<BroadcastPlatformLinkDto> PlatformLinks);

public sealed record PublicBroadcastDto(
    Guid Id,
    string Slug,
    string Title,
    string Description,
    string SpeakerName,
    string SeriesName,
    string ScriptureReference,
    string SermonNotesMarkdown,
    string? ThumbnailUrl,
    string Status,
    bool IsFeatured,
    bool PrayerRequestsEnabled,
    DateTimeOffset? ScheduledStartUtc,
    DateTimeOffset? ActualStartUtc,
    DateTimeOffset? EndedAtUtc,
    string ChaptersJson,
    string CtasJson,
    IReadOnlyList<BroadcastPlatformLinkDto> PlatformLinks);

public sealed record PublicActiveBroadcastResponse(
    bool HasLiveNow,
    PublicBroadcastDto? ActiveLive,
    PublicBroadcastDto? NextScheduled,
    PublicBroadcastDto? LatestReplay);

public sealed record PublicArchiveResponse(
    IReadOnlyList<PublicBroadcastDto> Items,
    int TotalCount,
    int Page,
    int PageSize);

public sealed record UpsertPlatformLinkRequest(
    string Url,
    LivePlatform? ExpectedPlatform = null,
    bool IsPrimary = false,
    bool ChatEnabled = true,
    int DisplayOrder = 0);

public sealed record CreateBroadcastRequest(
    string Title,
    string? Description = null,
    string? SpeakerName = null,
    string? SeriesName = null,
    string? ScriptureReference = null,
    string? ThumbnailUrl = null,
    DateTimeOffset? ScheduledStartUtc = null,
    bool PrayerRequestsEnabled = true,
    Guid? MediaProjectId = null,
    string? CustomSlug = null,
    IReadOnlyList<UpsertPlatformLinkRequest>? PlatformLinks = null);

public sealed record UpdateBroadcastRequest(
    string Title,
    string? Description = null,
    string? SpeakerName = null,
    string? SeriesName = null,
    string? ScriptureReference = null,
    string? SermonNotesMarkdown = null,
    string? ThumbnailUrl = null,
    DateTimeOffset? ScheduledStartUtc = null,
    bool PrayerRequestsEnabled = true,
    bool IsFeatured = false,
    Guid? MediaProjectId = null,
    string? ChaptersJson = null,
    string? CtasJson = null);

public sealed record ScheduleBroadcastRequest(DateTimeOffset ScheduledStartUtc);

public sealed record ResolveBroadcastUrlRequest(
    string Url,
    LivePlatform? ExpectedPlatform = null);

public sealed record ResolveBroadcastUrlResponse(
    string Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    bool SupportsEmbed,
    bool SupportsLiveChat,
    string? SuggestedTitle,
    string? SuggestedAuthor,
    string? SuggestedThumbnailUrl);
