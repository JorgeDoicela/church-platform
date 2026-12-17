using ChurchPlatform.Domain.Broadcasting;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface ILiveBroadcastRepository
{
    Task<LiveBroadcast?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<LiveBroadcast?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeBroadcastId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<LiveBroadcast>> ListByMinistryAsync(Guid ministryId, BroadcastStatus? status, CancellationToken cancellationToken = default);
    Task<LiveBroadcast?> GetActiveLivePublicAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<LiveBroadcast>> ListAllActiveLiveAsync(CancellationToken cancellationToken = default);
    Task<LiveBroadcast?> GetNextScheduledPublicAsync(DateTimeOffset nowUtc, CancellationToken cancellationToken = default);
    Task<LiveBroadcast?> GetLatestEndedPublicAsync(CancellationToken cancellationToken = default);
    Task<(IReadOnlyList<LiveBroadcast> Items, int TotalCount)> ListPublicArchiveAsync(
        string? series,
        string? speaker,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task AddAsync(LiveBroadcast broadcast, CancellationToken cancellationToken = default);
    void Remove(LiveBroadcast broadcast);
}

public interface IBroadcastAnalyticsRepository
{
    Task AddSnapshotAsync(BroadcastMetricSnapshot snapshot, CancellationToken cancellationToken = default);
    Task AddEventAsync(BroadcastEngagementEvent engagementEvent, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BroadcastMetricSnapshot>> ListSnapshotsByBroadcastAsync(Guid broadcastId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BroadcastEngagementEvent>> ListEventsByBroadcastAsync(Guid broadcastId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BroadcastMetricSnapshot>> ListSnapshotsByBroadcastIdsAsync(IReadOnlyCollection<Guid> broadcastIds, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BroadcastEngagementEvent>> ListEventsByBroadcastIdsAsync(IReadOnlyCollection<Guid> broadcastIds, CancellationToken cancellationToken = default);
}

public sealed record YouTubeVideoMetrics(
    int ConcurrentViewers,
    int TotalViews,
    int LikesCount,
    int CommentsCount);

public interface IYouTubeMetricsClient
{
    bool IsConfigured { get; }
    Task<YouTubeVideoMetrics?> FetchVideoMetricsAsync(string videoId, CancellationToken cancellationToken = default);
}

public interface IAnalyticsSaltProvider
{
    string GetSalt();
}

public interface IBroadcastPrayerRepository
{
    Task AddAsync(BroadcastPrayerRequest prayerRequest, CancellationToken cancellationToken = default);
    Task<BroadcastPrayerRequest?> GetByIdAsync(Guid prayerId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BroadcastPrayerRequest>> ListByMinistryAsync(
        Guid ministryId,
        Guid? broadcastId,
        PrayerRequestStatus? status,
        CancellationToken cancellationToken = default);
}

public sealed record ResolvedPlatformMetadata(
    LivePlatform Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    bool SupportsEmbed,
    bool SupportsLiveChat,
    string? SuggestedTitle,
    string? SuggestedAuthor,
    string? SuggestedThumbnailUrl);

public interface ILivePlatformMetadataProvider
{
    Task<ResolvedPlatformMetadata> ResolveAsync(
        string rawUrl,
        LivePlatform? expectedPlatform = null,
        CancellationToken cancellationToken = default);
}
