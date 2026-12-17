using ChurchPlatform.Domain.Broadcasting;

namespace ChurchPlatform.Application.Broadcasting.DTOs;

public sealed record RecordEngagementEventRequest(
    EngagementEventType EventType,
    LivePlatform? Platform = null,
    string? UtmSource = null,
    string? UtmCampaign = null,
    string? ReferrerHost = null,
    string? MetadataJson = null);

public sealed record RecordManualMetricsRequest(
    MetricPlatform Platform,
    int ConcurrentViewers,
    int TotalViews,
    int LikesCount = 0,
    int CommentsCount = 0,
    int SharesCount = 0);

public sealed record MetricTimelinePointDto(
    DateTimeOffset CapturedAtUtc,
    string Platform,
    string Source,
    int ConcurrentViewers,
    int TotalViews,
    int LikesCount);

public sealed record PlatformBreakdownDto(
    string Platform,
    int PeakConcurrentViewers,
    int TotalViews,
    int LikesCount,
    int ExternalClicks,
    int PlatformSwitches);

public sealed record TrafficSourceDto(
    string Source,
    int UniqueSessions,
    int TotalEvents);

public sealed record DeviceBreakdownDto(
    string DeviceType,
    int UniqueSessions);

public sealed record BroadcastAnalyticsSummaryDto(
    Guid BroadcastId,
    string Title,
    string Status,
    int WebUniqueViewers,
    int WebActiveConcurrentNow,
    double AverageWebWatchMinutes,
    int PeakTotalConcurrentViewers,
    int CombinedTotalViews,
    int TotalLikes,
    int TotalExternalClicks,
    int TotalShares,
    int TotalCalendarAdds,
    int TotalCtaClicks,
    IReadOnlyList<MetricTimelinePointDto> Timeline,
    IReadOnlyList<PlatformBreakdownDto> PlatformBreakdown,
    IReadOnlyList<TrafficSourceDto> TrafficSources,
    IReadOnlyList<DeviceBreakdownDto> DeviceBreakdown);

public sealed record OverviewBroadcastRowDto(
    Guid BroadcastId,
    string Title,
    string Status,
    DateTimeOffset? DateUtc,
    int WebUniqueViewers,
    int PeakConcurrentViewers,
    int CombinedTotalViews,
    int TotalExternalClicks);

public sealed record MinistryAnalyticsOverviewDto(
    int Days,
    int TotalBroadcasts,
    int TotalWebUniqueViewers,
    int CombinedTotalViews,
    int HighestPeakConcurrent,
    int TotalExternalClicks,
    IReadOnlyList<OverviewBroadcastRowDto> Broadcasts);
