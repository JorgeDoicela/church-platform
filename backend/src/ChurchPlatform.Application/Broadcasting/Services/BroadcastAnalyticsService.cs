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
        var broadcast = await broadcastRepository.GetEngagementTargetAsync(broadcastId, cancellationToken);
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

        var now = dateTimeProvider.UtcNow;
        var activeWindowCutoff = broadcast.Status == BroadcastStatus.Live ? now.AddMinutes(-2) : (DateTimeOffset?)null;

        var snapshots = await analyticsRepository.ListSnapshotsByBroadcastAsync(broadcastId, cancellationToken);
        var platformSnapshots = await analyticsRepository.GetPlatformSnapshotAggregatesAsync(broadcastId, cancellationToken);
        var eventAggregates = await analyticsRepository.GetEventAggregatesAsync(broadcastId, activeWindowCutoff, cancellationToken);

        var platformBreakdown = BuildPlatformBreakdown(
            platformSnapshots,
            eventAggregates.PlatformActions,
            eventAggregates.UniqueSessions,
            eventAggregates.ActiveWebNow);

        var peakTotalConcurrent = platformBreakdown.Sum(p => p.PeakConcurrentViewers);
        var combinedTotalViews = platformBreakdown.Sum(p => p.TotalViews);
        var totalLikes = platformBreakdown.Sum(p => p.LikesCount);

        var timeline = snapshots
            .Select(s => new MetricTimelinePointDto(
                s.CapturedAtUtc,
                s.Platform.ToString(),
                s.Source.ToString(),
                s.ConcurrentViewers,
                s.TotalViews,
                s.LikesCount))
            .ToArray();

        var trafficSources = eventAggregates.TrafficSources
            .Select(t => new TrafficSourceDto(t.Source, t.UniqueSessions, t.TotalEvents))
            .ToArray();

        var deviceBreakdown = eventAggregates.DeviceBreakdown
            .Select(d => new DeviceBreakdownDto(d.DeviceType, d.UniqueSessions))
            .ToArray();

        return new BroadcastAnalyticsSummaryDto(
            broadcast.Id,
            broadcast.Title,
            broadcast.Status.ToString(),
            WebUniqueViewers: eventAggregates.UniqueSessions,
            WebActiveConcurrentNow: eventAggregates.ActiveWebNow,
            AverageWebWatchMinutes: eventAggregates.AverageWatchMinutes,
            PeakTotalConcurrentViewers: peakTotalConcurrent,
            CombinedTotalViews: combinedTotalViews,
            TotalLikes: totalLikes,
            TotalExternalClicks: eventAggregates.TotalExternalClicks,
            TotalShares: eventAggregates.TotalShares,
            TotalCalendarAdds: eventAggregates.TotalCalendarAdds,
            TotalCtaClicks: eventAggregates.TotalCtaClicks,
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

        var scoped = await broadcastRepository.ListOverviewScopedAsync(ministryId, cutoff, cancellationToken);
        if (scoped.Count == 0)
        {
            return new MinistryAnalyticsOverviewDto(normalizedDays, 0, 0, 0, 0, 0, []);
        }

        var ids = scoped.Select(b => b.Id).ToArray();
        var aggregates = await analyticsRepository.GetOverviewAggregatesAsync(ids, cancellationToken);

        var snapshotsByBroadcast = aggregates.PlatformSnapshots
            .GroupBy(s => s.BroadcastId)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<PlatformSnapshotAggregate>)g
                    .Select(s => new PlatformSnapshotAggregate(s.Platform, s.PeakConcurrentViewers, s.TotalViews, s.LikesCount))
                    .ToArray());

        var eventsByBroadcast = aggregates.EventTotals
            .ToDictionary(e => e.BroadcastId);

        var rows = new List<OverviewBroadcastRowDto>(scoped.Count);
        foreach (var b in scoped)
        {
            var bSnaps = snapshotsByBroadcast.GetValueOrDefault(b.Id) ?? [];
            var bEvent = eventsByBroadcast.GetValueOrDefault(b.Id);
            var webUnique = bEvent?.UniqueSessions ?? 0;
            var externalClicks = bEvent?.ExternalClicks ?? 0;

            var breakdown = BuildPlatformBreakdown(bSnaps, [], webUnique, 0);
            var peak = breakdown.Sum(p => p.PeakConcurrentViewers);
            var views = breakdown.Sum(p => p.TotalViews);

            rows.Add(new OverviewBroadcastRowDto(
                b.Id,
                b.Title,
                b.Status.ToString(),
                b.EffectiveDateUtc,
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
        IReadOnlyList<PlatformSnapshotAggregate> snapshots,
        IReadOnlyList<PlatformEventActionAggregate> platformActions,
        int webUniqueSessions,
        int webActiveNow)
    {
        var snapByPlatform = snapshots.ToDictionary(s => s.Platform.ToString(), StringComparer.Ordinal);
        var actionsByPlatform = platformActions.ToDictionary(a => a.Platform.ToString(), StringComparer.Ordinal);

        var platforms = snapByPlatform.Keys
            .Concat(actionsByPlatform.Keys)
            .Append(MetricPlatform.Web.ToString())
            .Distinct(StringComparer.Ordinal)
            .ToArray();

        var result = new List<PlatformBreakdownDto>(platforms.Length);
        foreach (var platform in platforms)
        {
            snapByPlatform.TryGetValue(platform, out var snap);
            actionsByPlatform.TryGetValue(platform, out var actions);

            if (platform == MetricPlatform.Web.ToString())
            {
                result.Add(new PlatformBreakdownDto(
                    platform,
                    Math.Max(snap?.PeakConcurrentViewers ?? 0, webActiveNow),
                    Math.Max(webUniqueSessions, snap?.TotalViews ?? 0),
                    0,
                    0,
                    0));
            }
            else
            {
                result.Add(new PlatformBreakdownDto(
                    platform,
                    snap?.PeakConcurrentViewers ?? 0,
                    snap?.TotalViews ?? 0,
                    snap?.LikesCount ?? 0,
                    actions?.ExternalClicks ?? 0,
                    actions?.PlatformSwitches ?? 0));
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
