using System.Collections.Concurrent;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Communications;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Media;

public sealed class MediaJobBackgroundService(
    InProcessMediaJobQueue jobQueue,
    IServiceScopeFactory scopeFactory,
    IOptions<MediaProcessingOptions> options,
    ILogger<MediaJobBackgroundService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await RecoverPendingJobsOnStartupAsync(stoppingToken);

        var maxConcurrency = Math.Clamp(options.Value.MaxConcurrentJobs, 1, 4);
        using var semaphore = new SemaphoreSlim(maxConcurrency, maxConcurrency);
        var activeTasks = new ConcurrentDictionary<Task, byte>();

        await foreach (var mediaJobId in jobQueue.DequeueAllAsync(stoppingToken))
        {
            await semaphore.WaitAsync(stoppingToken);

            var workTask = Task.Run(async () =>
            {
                try
                {
                    using var scope = scopeFactory.CreateScope();
                    var processor = scope.ServiceProvider.GetRequiredService<MediaJobProcessor>();
                    await processor.ProcessAsync(mediaJobId, stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    // Graceful shutdown
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Background media worker failed while executing job {MediaJobId}.", mediaJobId);
                }
                finally
                {
                    semaphore.Release();
                }
            }, stoppingToken);

            activeTasks.TryAdd(workTask, 0);
            _ = workTask.ContinueWith(t => activeTasks.TryRemove(t, out _), TaskScheduler.Default);
        }

        if (!activeTasks.IsEmpty)
        {
            await Task.WhenAll(activeTasks.Keys);
        }
    }

    private async Task RecoverPendingJobsOnStartupAsync(CancellationToken stoppingToken)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var jobRepository = scope.ServiceProvider.GetRequiredService<IMediaJobRepository>();
            var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
            var dateTimeProvider = scope.ServiceProvider.GetRequiredService<IDateTimeProvider>();

            var pendingJobs = await jobRepository.ListPendingOrInterruptedAsync(stoppingToken);
            if (pendingJobs.Count == 0)
            {
                return;
            }

            var interruptedCount = 0;
            var reQueuedCount = 0;

            foreach (var job in pendingJobs)
            {
                if (job.Status == MediaJobStatus.Processing)
                {
                    job.Fail("Job execution was interrupted by a service restart.", dateTimeProvider.UtcNow);
                    interruptedCount++;
                }
                else if (job.Status == MediaJobStatus.Queued)
                {
                    await jobQueue.EnqueueAsync(job.Id, stoppingToken);
                    reQueuedCount++;
                }
            }

            if (interruptedCount > 0)
            {
                await unitOfWork.SaveChangesAsync(stoppingToken);
            }

            logger.LogInformation(
                "Media job startup recovery completed: {ReQueuedCount} queued jobs re-enqueued, {InterruptedCount} interrupted jobs marked as failed.",
                reQueuedCount,
                interruptedCount);
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Shutdown during startup recovery
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to recover pending media jobs on startup.");
        }
    }
}
