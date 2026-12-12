using System.Text.Json;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public sealed class MediaJob : AuditableEntity
{
    private MediaJob() { }

    public Guid MinistryId { get; private set; }
    public Guid? MediaProjectId { get; private set; }
    public MediaJobType JobType { get; private set; }
    public MediaJobStatus Status { get; private set; }
    public int ProgressPercentage { get; private set; }
    public Guid? SourceAssetId { get; private set; }
    public MediaAsset? SourceAsset { get; private set; }
    public Guid? SecondaryAssetId { get; private set; }
    public MediaAsset? SecondaryAsset { get; private set; }
    public Guid? OutputAssetId { get; private set; }
    public MediaAsset? OutputAsset { get; private set; }
    public string ParametersJson { get; private set; } = "{}";
    public string? ErrorMessage { get; private set; }
    public DateTimeOffset? StartedAtUtc { get; private set; }
    public DateTimeOffset? CompletedAtUtc { get; private set; }

    public static MediaJob CreateVideoCut(
        Guid ministryId,
        Guid? mediaProjectId,
        Guid sourceAssetId,
        TimeRange range,
        bool losslessCopy,
        string outputFileName)
    {
        ValidateBase(ministryId, sourceAssetId);

        if (string.IsNullOrWhiteSpace(outputFileName))
        {
            throw new DomainException("MediaJob.InvalidOutputFileName", "Output file name is required.");
        }

        var parameters = JsonSerializer.Serialize(new
        {
            startSeconds = range.StartSeconds,
            endSeconds = range.EndSeconds,
            durationSeconds = range.DurationSeconds,
            losslessCopy,
            outputFileName = outputFileName.Trim()
        });

        return new MediaJob
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            JobType = MediaJobType.VideoCut,
            Status = MediaJobStatus.Queued,
            ProgressPercentage = 0,
            SourceAssetId = sourceAssetId,
            ParametersJson = parameters
        };
    }

    public static MediaJob CreateAudioAlign(
        Guid ministryId,
        Guid? mediaProjectId,
        Guid videoAssetId,
        Guid audioAssetId,
        AudioAlignmentOptions options,
        string outputFileName)
    {
        ValidateBase(ministryId, videoAssetId);

        if (audioAssetId == Guid.Empty)
        {
            throw new DomainException("MediaJob.InvalidAudioAsset", "Secondary audio asset ID is required.");
        }

        if (string.IsNullOrWhiteSpace(outputFileName))
        {
            throw new DomainException("MediaJob.InvalidOutputFileName", "Output file name is required.");
        }

        var parameters = JsonSerializer.Serialize(new
        {
            offsetMilliseconds = options.OffsetMilliseconds,
            normalizeLoudness = options.NormalizeLoudness,
            targetLufs = options.TargetLufs,
            outputFileName = outputFileName.Trim()
        });

        return new MediaJob
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            JobType = MediaJobType.AudioAlign,
            Status = MediaJobStatus.Queued,
            ProgressPercentage = 0,
            SourceAssetId = videoAssetId,
            SecondaryAssetId = audioAssetId,
            ParametersJson = parameters
        };
    }

    public static MediaJob CreateAudioNormalize(
        Guid ministryId,
        Guid? mediaProjectId,
        Guid sourceAssetId,
        string sourceFileName,
        AudioNormalizationOptions options,
        string outputFileName,
        Guid? batchId = null)
    {
        ValidateBase(ministryId, sourceAssetId);

        if (string.IsNullOrWhiteSpace(outputFileName))
        {
            throw new DomainException("MediaJob.InvalidOutputFileName", "Output file name is required.");
        }

        var parameters = JsonSerializer.Serialize(new
        {
            batchId = batchId?.ToString("N"),
            sourceFileName = sourceFileName.Trim(),
            outputFileName = outputFileName.Trim(),
            targetLufs = options.TargetLufs,
            truePeakDb = options.TruePeakDb,
            loudnessRange = options.LoudnessRange,
            audioBitrateKbps = options.AudioBitrateKbps,
            twoPass = true
        });

        return new MediaJob
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            JobType = MediaJobType.AudioNormalize,
            Status = MediaJobStatus.Queued,
            ProgressPercentage = 0,
            SourceAssetId = sourceAssetId,
            ParametersJson = parameters
        };
    }

    public static MediaJob CreateExternalDownload(
        Guid ministryId,
        Guid? mediaProjectId,
        Uri sourceUrl,
        string outputFileName)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("MediaJob.InvalidMinistry", "Ministry ID is required.");
        }

        if (sourceUrl.Scheme is not ("http" or "https"))
        {
            throw new DomainException("MediaJob.InvalidSourceUrl", "Only HTTP and HTTPS URLs are supported.");
        }

        if (string.IsNullOrWhiteSpace(outputFileName))
        {
            throw new DomainException("MediaJob.InvalidOutputFileName", "Output file name is required.");
        }

        var parameters = JsonSerializer.Serialize(new
        {
            sourceUrl = sourceUrl.ToString(),
            outputFileName = outputFileName.Trim()
        });

        return new MediaJob
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            JobType = MediaJobType.ExternalDownload,
            Status = MediaJobStatus.Queued,
            ProgressPercentage = 0,
            ParametersJson = parameters
        };
    }

    public void StartProcessing(DateTimeOffset startedAtUtc)
    {
        if (Status != MediaJobStatus.Queued)
        {
            throw new DomainException("MediaJob.InvalidTransition", $"Cannot start a job in status '{Status}'.");
        }

        Status = MediaJobStatus.Processing;
        StartedAtUtc = startedAtUtc;
        ProgressPercentage = 5;
    }

    public void UpdateProgress(int percentage)
    {
        if (Status != MediaJobStatus.Processing)
        {
            throw new DomainException("MediaJob.InvalidTransition", "Progress can only be updated while processing.");
        }

        ProgressPercentage = Math.Clamp(percentage, 0, 99);
    }

    public void Complete(Guid outputAssetId, DateTimeOffset completedAtUtc)
    {
        if (Status != MediaJobStatus.Processing)
        {
            throw new DomainException("MediaJob.InvalidTransition", $"Cannot complete a job in status '{Status}'.");
        }

        if (outputAssetId == Guid.Empty)
        {
            throw new DomainException("MediaJob.InvalidOutputAsset", "Output asset ID is required on completion.");
        }

        OutputAssetId = outputAssetId;
        Status = MediaJobStatus.Completed;
        ProgressPercentage = 100;
        CompletedAtUtc = completedAtUtc;
        ErrorMessage = null;
    }

    public void Fail(string errorMessage, DateTimeOffset failedAtUtc)
    {
        Status = MediaJobStatus.Failed;
        ErrorMessage = string.IsNullOrWhiteSpace(errorMessage) ? "Unknown media processing error." : errorMessage.Trim();
        CompletedAtUtc = failedAtUtc;
    }

    public void Cancel(DateTimeOffset cancelledAtUtc)
    {
        if (Status is MediaJobStatus.Completed or MediaJobStatus.Failed)
        {
            throw new DomainException("MediaJob.InvalidTransition", $"Cannot cancel a job in status '{Status}'.");
        }

        Status = MediaJobStatus.Cancelled;
        CompletedAtUtc = cancelledAtUtc;
    }

    private static void ValidateBase(Guid ministryId, Guid sourceAssetId)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("MediaJob.InvalidMinistry", "Ministry ID is required.");
        }

        if (sourceAssetId == Guid.Empty)
        {
            throw new DomainException("MediaJob.InvalidSourceAsset", "Source asset ID is required.");
        }
    }
}
