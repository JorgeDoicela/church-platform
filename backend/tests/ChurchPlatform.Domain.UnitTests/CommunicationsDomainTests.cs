using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class CommunicationsDomainTests
{
    [Fact]
    public void TimeRange_Create_WithValidRange_CalculatesDuration()
    {
        var range = TimeRange.Create(12.5, 45.0);

        Assert.Equal(12.5, range.StartSeconds);
        Assert.Equal(45.0, range.EndSeconds);
        Assert.Equal(32.5, range.DurationSeconds);
    }

    [Theory]
    [InlineData(-1, 10)]
    [InlineData(10, 10)]
    [InlineData(20, 10)]
    public void TimeRange_Create_WithInvalidBounds_ThrowsDomainException(double start, double end)
    {
        Assert.Throws<DomainException>(() => TimeRange.Create(start, end));
    }

    [Fact]
    public void AudioAlignmentOptions_Create_WithOutOfRangeLufs_ThrowsDomainException()
    {
        Assert.Throws<DomainException>(() => AudioAlignmentOptions.Create(250, normalizeLoudness: true, targetLufs: -2.0));
    }

    [Fact]
    public void MediaJob_Lifecycle_TransitionsCleanlyFromQueuedToCompleted()
    {
        var ministryId = Guid.NewGuid();
        var sourceAssetId = Guid.NewGuid();
        var outputAssetId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        var job = MediaJob.CreateVideoCut(
            ministryId,
            mediaProjectId: null,
            sourceAssetId,
            TimeRange.Create(0, 60),
            losslessCopy: true,
            outputFileName: "sermon-clip.mp4");

        Assert.Equal(MediaJobStatus.Queued, job.Status);
        Assert.Equal(0, job.ProgressPercentage);

        job.StartProcessing(now);
        Assert.Equal(MediaJobStatus.Processing, job.Status);

        job.UpdateProgress(65);
        Assert.Equal(65, job.ProgressPercentage);

        job.Complete(outputAssetId, now.AddMinutes(1));
        Assert.Equal(MediaJobStatus.Completed, job.Status);
        Assert.Equal(100, job.ProgressPercentage);
        Assert.Equal(outputAssetId, job.OutputAssetId);
    }

    [Fact]
    public void MediaJob_CompleteFromQueued_ThrowsDomainException()
    {
        var job = MediaJob.CreateVideoCut(
            Guid.NewGuid(),
            null,
            Guid.NewGuid(),
            TimeRange.Create(5, 15),
            true,
            "clip.mp4");

        Assert.Throws<DomainException>(() => job.Complete(Guid.NewGuid(), DateTimeOffset.UtcNow));
    }

    [Fact]
    public void CoordinationTask_Create_InitializesInBacklog()
    {
        var task = CoordinationTask.Create(
            Guid.NewGuid(),
            null,
            "Edit Sunday sermon highlight",
            "Cut 60s reel with normalized audio",
            TaskPriority.High,
            assignedUserId: null,
            dueDateUtc: DateTimeOffset.UtcNow.AddDays(2));

        Assert.Equal(CoordinationTaskStatus.Backlog, task.Status);
        task.ChangeStatus(CoordinationTaskStatus.InProgress);
        Assert.Equal(CoordinationTaskStatus.InProgress, task.Status);
    }
}
