using ChurchPlatform.Domain.Broadcasting;

namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record BroadcastEngagementTarget(
    BroadcastStatus Status,
    bool PrayerRequestsEnabled);

public sealed record BroadcastOverviewItem(
    Guid Id,
    string Title,
    BroadcastStatus Status,
    DateTimeOffset EffectiveDateUtc);

public sealed record PlatformSnapshotAggregate(
    MetricPlatform Platform,
    int PeakConcurrentViewers,
    int TotalViews,
    int LikesCount);

public sealed record BroadcastPlatformSnapshotAggregate(
    Guid BroadcastId,
    MetricPlatform Platform,
    int PeakConcurrentViewers,
    int TotalViews,
    int LikesCount);

public sealed record PlatformEventActionAggregate(
    LivePlatform Platform,
    int ExternalClicks,
    int PlatformSwitches);

public sealed record TrafficSourceAggregate(
    string Source,
    int UniqueSessions,
    int TotalEvents);

public sealed record DeviceBreakdownAggregate(
    string DeviceType,
    int UniqueSessions);

public sealed record BroadcastEventAggregates(
    int UniqueSessions,
    int ActiveWebNow,
    double AverageWatchMinutes,
    int TotalExternalClicks,
    int TotalShares,
    int TotalCalendarAdds,
    int TotalCtaClicks,
    IReadOnlyList<PlatformEventActionAggregate> PlatformActions,
    IReadOnlyList<TrafficSourceAggregate> TrafficSources,
    IReadOnlyList<DeviceBreakdownAggregate> DeviceBreakdown);

public sealed record BroadcastOverviewEventAggregate(
    Guid BroadcastId,
    int UniqueSessions,
    int ExternalClicks);

public sealed record MinistryOverviewAggregates(
    IReadOnlyList<BroadcastPlatformSnapshotAggregate> PlatformSnapshots,
    IReadOnlyList<BroadcastOverviewEventAggregate> EventTotals);

public interface ILiveBroadcastRepository
{
    Task<LiveBroadcast?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<BroadcastEngagementTarget?> GetEngagementTargetAsync(Guid id, CancellationToken cancellationToken = default);
    Task<LiveBroadcast?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeBroadcastId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<LiveBroadcast>> ListByMinistryAsync(Guid ministryId, BroadcastStatus? status, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BroadcastOverviewItem>> ListOverviewScopedAsync(Guid ministryId, DateTimeOffset cutoffUtc, CancellationToken cancellationToken = default);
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
    Task<IReadOnlyList<PlatformSnapshotAggregate>> GetPlatformSnapshotAggregatesAsync(Guid broadcastId, CancellationToken cancellationToken = default);
    Task<BroadcastEventAggregates> GetEventAggregatesAsync(Guid broadcastId, DateTimeOffset? activeWindowCutoffUtc, CancellationToken cancellationToken = default);
    Task<MinistryOverviewAggregates> GetOverviewAggregatesAsync(IReadOnlyCollection<Guid> broadcastIds, CancellationToken cancellationToken = default);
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
