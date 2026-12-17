using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Broadcasting;

public sealed class BroadcastMetricsSyncBackgroundService(
    IServiceScopeFactory scopeFactory,
    IYouTubeMetricsClient youTubeMetricsClient,
    IOptions<YouTubeApiOptions> options,
    ILogger<BroadcastMetricsSyncBackgroundService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var intervalSeconds = Math.Clamp(options.Value.PollingIntervalSeconds, 60, 900);
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(intervalSeconds));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await SyncActiveBroadcastsAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Unexpected error while syncing live broadcast metrics.");
            }

            if (!await timer.WaitForNextTickAsync(stoppingToken))
            {
                break;
            }
        }
    }

    private async Task SyncActiveBroadcastsAsync(CancellationToken cancellationToken)
    {
        if (!youTubeMetricsClient.IsConfigured)
        {
            return;
        }

        using var scope = scopeFactory.CreateScope();
        var broadcastRepository = scope.ServiceProvider.GetRequiredService<ILiveBroadcastRepository>();
        var analyticsRepository = scope.ServiceProvider.GetRequiredService<IBroadcastAnalyticsRepository>();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var dateTimeProvider = scope.ServiceProvider.GetRequiredService<IDateTimeProvider>();

        var liveBroadcasts = await broadcastRepository.ListAllActiveLiveAsync(cancellationToken);
        if (liveBroadcasts.Count == 0)
        {
            return;
        }

        var capturedSnapshots = 0;
        var now = dateTimeProvider.UtcNow;

        foreach (var broadcast in liveBroadcasts)
        {
            var ytLink = broadcast.PlatformLinks.FirstOrDefault(l =>
                l.IsActive &&
                l.Platform == LivePlatform.YouTube &&
                !string.IsNullOrWhiteSpace(l.ExternalVideoId) &&
                l.ExternalVideoId.Length == 11);

            if (ytLink?.ExternalVideoId is null)
            {
                continue;
            }

            var metrics = await youTubeMetricsClient.FetchVideoMetricsAsync(ytLink.ExternalVideoId, cancellationToken);
            if (metrics is null)
            {
                continue;
            }

            var snapshot = BroadcastMetricSnapshot.Create(
                broadcast.Id,
                MetricPlatform.YouTube,
                MetricSource.ApiPoll,
                now,
                metrics.ConcurrentViewers,
                metrics.TotalViews,
                metrics.LikesCount,
                metrics.CommentsCount);

            await analyticsRepository.AddSnapshotAsync(snapshot, cancellationToken);
            capturedSnapshots++;
        }

        if (capturedSnapshots > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Captured {SnapshotCount} YouTube live metric snapshot(s).", capturedSnapshots);
        }
    }
}
