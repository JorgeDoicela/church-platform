using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Broadcasting.Services;

public interface IBroadcastAnalyticsService
{
    Task<Result> RecordPublicEventAsync(
        Guid broadcastId,
        RecordEngagementEventRequest request,
        string clientIp,
        string? userAgent,
        CancellationToken cancellationToken = default);

    Task<Result<MetricTimelinePointDto>> RecordManualMetricsAsync(
        Guid ministryId,
        Guid broadcastId,
        RecordManualMetricsRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<BroadcastAnalyticsSummaryDto>> GetBroadcastAnalyticsAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default);

    Task<Result<MinistryAnalyticsOverviewDto>> GetOverviewAsync(
        Guid ministryId,
        int days,
        CancellationToken cancellationToken = default);

    Task<Result<(string FileName, string Content)>> ExportBroadcastCsvAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default);
}

public sealed class BroadcastAnalyticsService(
    ILiveBroadcastRepository broadcastRepository,
    IBroadcastAnalyticsRepository analyticsRepository,
    IAnalyticsSaltProvider saltProvider,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider) : IBroadcastAnalyticsService
{
    public async Task<Result> RecordPublicEventAsync(
        Guid broadcastId,
        RecordEngagementEventRequest request,
        string clientIp,
        string? userAgent,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.Status == BroadcastStatus.Draft)
        {
            return Result.Failure(Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión."));
        }

        var now = dateTimeProvider.UtcNow;
        var sessionHash = ComputeSessionHash(clientIp, userAgent, now, saltProvider.GetSalt());
        var deviceType = DetectDeviceType(userAgent);

        var engagementEvent = BroadcastEngagementEvent.Create(
            broadcastId,
            request.EventType,
            request.Platform,
            sessionHash,
            deviceType,
            request.UtmSource,
            request.UtmCampaign,
            request.ReferrerHost,
            request.MetadataJson,
            now);

        await analyticsRepository.AddEventAsync(engagementEvent, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result<MetricTimelinePointDto>> RecordManualMetricsAsync(
        Guid ministryId,
        Guid broadcastId,
        RecordManualMetricsRequest request,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        var snapshot = BroadcastMetricSnapshot.Create(
            broadcastId,
            request.Platform,
            MetricSource.ManualEntry,
            dateTimeProvider.UtcNow,
            request.ConcurrentViewers,
            request.TotalViews,
            request.LikesCount,
            request.CommentsCount,
            request.SharesCount);

        await analyticsRepository.AddSnapshotAsync(snapshot, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new MetricTimelinePointDto(
            snapshot.CapturedAtUtc,
            snapshot.Platform.ToString(),
            snapshot.Source.ToString(),
            snapshot.ConcurrentViewers,
            snapshot.TotalViews,
            snapshot.LikesCount);
    }

    public async Task<Result<BroadcastAnalyticsSummaryDto>> GetBroadcastAnalyticsAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var broadcast = await broadcastRepository.GetByIdAsync(broadcastId, cancellationToken);
        if (broadcast is null || broadcast.MinistryId != ministryId)
        {
            return Error.NotFound("Broadcasting.NotFound", "No se encontró la transmisión en vivo.");
        }

        var snapshots = await analyticsRepository.ListSnapshotsByBroadcastAsync(broadcastId, cancellationToken);
        var events = await analyticsRepository.ListEventsByBroadcastAsync(broadcastId, cancellationToken);
        var now = dateTimeProvider.UtcNow;

        var uniqueSessions = events.Select(e => e.SessionHash).Distinct().Count();
        var activeWebNow = broadcast.Status == BroadcastStatus.Live
            ? events
                .Where(e => e.OccurredAtUtc >= now.AddMinutes(-2) &&
                            e.EventType is EngagementEventType.PageView or EngagementEventType.Play or EngagementEventType.Heartbeat)
                .Select(e => e.SessionHash)
                .Distinct()
                .Count()
            : 0;

        var heartbeatsBySession = events
            .Where(e => e.EventType == EngagementEventType.Heartbeat)
            .GroupBy(e => e.SessionHash)
            .Select(g => g.Count())
            .ToArray();

        var averageWatchMinutes = heartbeatsBySession.Length > 0
            ? Math.Round(heartbeatsBySession.Average(), 1)
            : 0.0;

        var platformBreakdown = BuildPlatformBreakdown(snapshots, events, uniqueSessions, activeWebNow);
        var peakTotalConcurrent = platformBreakdown.Sum(p => p.PeakConcurrentViewers);
        var combinedTotalViews = platformBreakdown.Sum(p => p.TotalViews);
        var totalLikes = platformBreakdown.Sum(p => p.LikesCount);

        var timeline = snapshots
            .OrderBy(s => s.CapturedAtUtc)
            .Select(s => new MetricTimelinePointDto(
                s.CapturedAtUtc,
                s.Platform.ToString(),
                s.Source.ToString(),
                s.ConcurrentViewers,
                s.TotalViews,
                s.LikesCount))
            .ToArray();

        var trafficSources = events
            .GroupBy(e => !string.IsNullOrWhiteSpace(e.UtmSource)
                ? e.UtmSource!
                : !string.IsNullOrWhiteSpace(e.ReferrerHost)
                    ? e.ReferrerHost!
                    : "Directo")
            .Select(g => new TrafficSourceDto(
                g.Key,
                g.Select(x => x.SessionHash).Distinct().Count(),
                g.Count()))
            .OrderByDescending(x => x.UniqueSessions)
            .Take(10)
            .ToArray();

        var deviceBreakdown = events
            .GroupBy(e => e.DeviceType)
            .Select(g => new DeviceBreakdownDto(
                g.Key,
                g.Select(x => x.SessionHash).Distinct().Count()))
            .OrderByDescending(x => x.UniqueSessions)
            .ToArray();

        return new BroadcastAnalyticsSummaryDto(
            broadcast.Id,
            broadcast.Title,
            broadcast.Status.ToString(),
            WebUniqueViewers: uniqueSessions,
            WebActiveConcurrentNow: activeWebNow,
            AverageWebWatchMinutes: averageWatchMinutes,
            PeakTotalConcurrentViewers: peakTotalConcurrent,
            CombinedTotalViews: combinedTotalViews,
            TotalLikes: totalLikes,
            TotalExternalClicks: events.Count(e => e.EventType == EngagementEventType.ExternalClick),
            TotalShares: events.Count(e => e.EventType == EngagementEventType.Share),
            TotalCalendarAdds: events.Count(e => e.EventType == EngagementEventType.CalendarAdd),
            TotalCtaClicks: events.Count(e => e.EventType == EngagementEventType.CtaClick),
            Timeline: timeline,
            PlatformBreakdown: platformBreakdown,
            TrafficSources: trafficSources,
            DeviceBreakdown: deviceBreakdown);
    }

    public async Task<Result<MinistryAnalyticsOverviewDto>> GetOverviewAsync(
        Guid ministryId,
        int days,
        CancellationToken cancellationToken = default)
    {
        var normalizedDays = Math.Clamp(days, 7, 365);
        var cutoff = dateTimeProvider.UtcNow.AddDays(-normalizedDays);

        var allBroadcasts = await broadcastRepository.ListByMinistryAsync(ministryId, null, cancellationToken);
        var scoped = allBroadcasts
            .Where(b => (b.ActualStartUtc ?? b.ScheduledStartUtc ?? b.CreatedAtUtc) >= cutoff)
            .ToArray();

        if (scoped.Length == 0)
        {
            return new MinistryAnalyticsOverviewDto(normalizedDays, 0, 0, 0, 0, 0, []);
        }

        var ids = scoped.Select(b => b.Id).ToArray();
        var snapshots = await analyticsRepository.ListSnapshotsByBroadcastIdsAsync(ids, cancellationToken);
        var events = await analyticsRepository.ListEventsByBroadcastIdsAsync(ids, cancellationToken);

        var snapshotsByBroadcast = snapshots.GroupBy(s => s.BroadcastId).ToDictionary(g => g.Key, g => g.ToArray());
        var eventsByBroadcast = events.GroupBy(e => e.BroadcastId).ToDictionary(g => g.Key, g => g.ToArray());

        var rows = new List<OverviewBroadcastRowDto>(scoped.Length);
        foreach (var b in scoped)
        {
            var bSnaps = snapshotsByBroadcast.GetValueOrDefault(b.Id) ?? [];
            var bEvents = eventsByBroadcast.GetValueOrDefault(b.Id) ?? [];

            var webUnique = bEvents.Select(e => e.SessionHash).Distinct().Count();
            var breakdown = BuildPlatformBreakdown(bSnaps, bEvents, webUnique, 0);
            var peak = breakdown.Sum(p => p.PeakConcurrentViewers);
            var views = breakdown.Sum(p => p.TotalViews);
            var externalClicks = bEvents.Count(e => e.EventType == EngagementEventType.ExternalClick);

            rows.Add(new OverviewBroadcastRowDto(
                b.Id,
                b.Title,
                b.Status.ToString(),
                b.ActualStartUtc ?? b.ScheduledStartUtc ?? b.CreatedAtUtc,
                webUnique,
                peak,
                views,
                externalClicks));
        }

        return new MinistryAnalyticsOverviewDto(
            normalizedDays,
            rows.Count,
            rows.Sum(r => r.WebUniqueViewers),
            rows.Sum(r => r.CombinedTotalViews),
            rows.Count > 0 ? rows.Max(r => r.PeakConcurrentViewers) : 0,
            rows.Sum(r => r.TotalExternalClicks),
            rows);
    }

    public async Task<Result<(string FileName, string Content)>> ExportBroadcastCsvAsync(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var summaryResult = await GetBroadcastAnalyticsAsync(ministryId, broadcastId, cancellationToken);
        if (summaryResult.IsFailure)
        {
            return summaryResult.Error;
        }

        var s = summaryResult.Value;
        var sb = new StringBuilder();
        sb.AppendLine("Section,Metric,PlatformOrSource,Value");
        sb.AppendLine($"Summary,Title,,{EscapeCsv(s.Title)}");
        sb.AppendLine($"Summary,Status,,{EscapeCsv(s.Status)}");
        sb.AppendLine($"Summary,WebUniqueViewers,Web,{s.WebUniqueViewers}");
        sb.AppendLine($"Summary,AverageWebWatchMinutes,Web,{s.AverageWebWatchMinutes.ToString(CultureInfo.InvariantCulture)}");
        sb.AppendLine($"Summary,PeakTotalConcurrentViewers,All,{s.PeakTotalConcurrentViewers}");
        sb.AppendLine($"Summary,CombinedTotalViews,All,{s.CombinedTotalViews}");
        sb.AppendLine($"Summary,TotalLikes,All,{s.TotalLikes}");
        sb.AppendLine($"Summary,TotalExternalClicks,All,{s.TotalExternalClicks}");
        sb.AppendLine($"Summary,TotalShares,All,{s.TotalShares}");
        sb.AppendLine($"Summary,TotalCalendarAdds,All,{s.TotalCalendarAdds}");

        foreach (var p in s.PlatformBreakdown)
        {
            sb.AppendLine($"Platform,PeakConcurrentViewers,{EscapeCsv(p.Platform)},{p.PeakConcurrentViewers}");
            sb.AppendLine($"Platform,TotalViews,{EscapeCsv(p.Platform)},{p.TotalViews}");
            sb.AppendLine($"Platform,LikesCount,{EscapeCsv(p.Platform)},{p.LikesCount}");
            sb.AppendLine($"Platform,ExternalClicks,{EscapeCsv(p.Platform)},{p.ExternalClicks}");
        }

        foreach (var src in s.TrafficSources)
        {
            sb.AppendLine($"TrafficSource,UniqueSessions,{EscapeCsv(src.Source)},{src.UniqueSessions}");
        }

        foreach (var point in s.Timeline)
        {
            sb.AppendLine($"Timeline,{point.CapturedAtUtc:O},{EscapeCsv(point.Platform)},{point.ConcurrentViewers}");
        }

        var safeFileName = $"analytics-{broadcastId:N}.csv";
        return (safeFileName, sb.ToString());
    }

    private static IReadOnlyList<PlatformBreakdownDto> BuildPlatformBreakdown(
        IReadOnlyList<BroadcastMetricSnapshot> snapshots,
        IReadOnlyList<BroadcastEngagementEvent> events,
        int webUniqueSessions,
        int webActiveNow)
    {
        var platforms = snapshots.Select(s => s.Platform.ToString())
            .Concat(events.Where(e => e.Platform.HasValue).Select(e => e.Platform!.Value.ToString()))
            .Append(MetricPlatform.Web.ToString())
            .Distinct()
            .ToArray();

        var result = new List<PlatformBreakdownDto>(platforms.Length);
        foreach (var platform in platforms)
        {
            var platformSnaps = snapshots.Where(s => s.Platform.ToString() == platform).ToArray();
            var externalClicks = events.Count(e => e.EventType == EngagementEventType.ExternalClick && e.Platform?.ToString() == platform);
            var switches = events.Count(e => e.EventType == EngagementEventType.PlatformSwitch && e.Platform?.ToString() == platform);

            if (platform == MetricPlatform.Web.ToString())
            {
                var snapPeak = platformSnaps.Length > 0 ? platformSnaps.Max(s => s.ConcurrentViewers) : 0;
                result.Add(new PlatformBreakdownDto(
                    platform,
                    Math.Max(snapPeak, webActiveNow),
                    Math.Max(webUniqueSessions, platformSnaps.Length > 0 ? platformSnaps.Max(s => s.TotalViews) : 0),
                    0,
                    0,
                    0));
            }
            else
            {
                result.Add(new PlatformBreakdownDto(
                    platform,
                    platformSnaps.Length > 0 ? platformSnaps.Max(s => s.ConcurrentViewers) : 0,
                    platformSnaps.Length > 0 ? platformSnaps.Max(s => s.TotalViews) : 0,
                    platformSnaps.Length > 0 ? platformSnaps.Max(s => s.LikesCount) : 0,
                    externalClicks,
                    switches));
            }
        }

        return result.OrderByDescending(p => p.TotalViews).ThenByDescending(p => p.PeakConcurrentViewers).ToArray();
    }

    public static string ComputeSessionHash(string clientIp, string? userAgent, DateTimeOffset utcNow, string salt)
    {
        var dayStamp = utcNow.UtcDateTime.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var payload = $"{clientIp}|{userAgent ?? string.Empty}|{dayStamp}|{salt}";
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(payload));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    public static string DetectDeviceType(string? userAgent)
    {
        if (string.IsNullOrWhiteSpace(userAgent))
        {
            return "Desktop";
        }

        if (userAgent.Contains("iPad", StringComparison.OrdinalIgnoreCase) ||
            userAgent.Contains("Tablet", StringComparison.OrdinalIgnoreCase))
        {
            return "Tablet";
        }

        if (userAgent.Contains("Mobile", StringComparison.OrdinalIgnoreCase) ||
            userAgent.Contains("Android", StringComparison.OrdinalIgnoreCase) ||
            userAgent.Contains("iPhone", StringComparison.OrdinalIgnoreCase))
        {
            return "Mobile";
        }

        return "Desktop";
    }

    private static string EscapeCsv(string value)
    {
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n') || value.Contains('\r'))
        {
            return $"\"{value.Replace("\"", "\"\"")}\"";
        }
        return value;
    }
}
