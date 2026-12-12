using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.Services;

public interface IMediaJobService
{
    Task<Result<IReadOnlyList<MediaJobDto>>> ListAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default);
    Task<Result<MediaJobDto>> GetByIdAsync(Guid ministryId, Guid jobId, CancellationToken cancellationToken = default);
    Task<Result<MediaJobDto>> EnqueueVideoCutAsync(Guid ministryId, EnqueueVideoCutRequest request, CancellationToken cancellationToken = default);
    Task<Result<MediaJobDto>> EnqueueAudioAlignAsync(Guid ministryId, EnqueueAudioAlignRequest request, CancellationToken cancellationToken = default);
    Task<Result<MediaJobDto>> EnqueueExternalDownloadAsync(Guid ministryId, EnqueueExternalDownloadRequest request, CancellationToken cancellationToken = default);
}

public sealed class MediaJobService(
    IMediaJobRepository jobRepository,
    IMediaAssetRepository assetRepository,
    IMediaJobQueue jobQueue,
    IUnitOfWork unitOfWork) : IMediaJobService
{
    public async Task<Result<IReadOnlyList<MediaJobDto>>> ListAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default)
    {
        var jobs = await jobRepository.ListByMinistryAsync(ministryId, projectId, cancellationToken);
        var dtos = jobs.Select(MapToDto).ToArray();
        return Result.Success<IReadOnlyList<MediaJobDto>>(dtos);
    }

    public async Task<Result<MediaJobDto>> GetByIdAsync(Guid ministryId, Guid jobId, CancellationToken cancellationToken = default)
    {
        var job = await jobRepository.GetByIdAsync(jobId, cancellationToken);
        if (job is null || job.MinistryId != ministryId)
        {
            return Error.NotFound("Communications.Job.NotFound", "Media job was not found.");
        }

        return MapToDto(job);
    }

    public async Task<Result<MediaJobDto>> EnqueueVideoCutAsync(Guid ministryId, EnqueueVideoCutRequest request, CancellationToken cancellationToken = default)
    {
        var sourceAsset = await assetRepository.GetByIdAsync(request.SourceAssetId, cancellationToken);
        if (sourceAsset is null || sourceAsset.MinistryId != ministryId || sourceAsset.Status != MediaAssetStatus.Ready)
        {
            return Error.NotFound("Communications.Asset.SourceNotReady", "Source media asset was not found or is not ready.");
        }

        var range = TimeRange.Create(request.StartSeconds, request.EndSeconds);
        var job = MediaJob.CreateVideoCut(ministryId, request.MediaProjectId, sourceAsset.Id, range, request.LosslessCopy, request.OutputFileName);

        await jobRepository.AddAsync(job, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await jobQueue.EnqueueAsync(job.Id, cancellationToken);

        return MapToDto(job);
    }

    public async Task<Result<MediaJobDto>> EnqueueAudioAlignAsync(Guid ministryId, EnqueueAudioAlignRequest request, CancellationToken cancellationToken = default)
    {
        var videoAsset = await assetRepository.GetByIdAsync(request.VideoAssetId, cancellationToken);
        var audioAsset = await assetRepository.GetByIdAsync(request.AudioAssetId, cancellationToken);

        if (videoAsset is null || videoAsset.MinistryId != ministryId || videoAsset.Status != MediaAssetStatus.Ready)
        {
            return Error.NotFound("Communications.Asset.VideoNotReady", "Source video asset was not found or is not ready.");
        }

        if (audioAsset is null || audioAsset.MinistryId != ministryId || audioAsset.Status != MediaAssetStatus.Ready)
        {
            return Error.NotFound("Communications.Asset.AudioNotReady", "Source audio asset was not found or is not ready.");
        }

        var options = AudioAlignmentOptions.Create(request.OffsetMilliseconds, request.NormalizeLoudness, request.TargetLufs);
        var job = MediaJob.CreateAudioAlign(ministryId, request.MediaProjectId, videoAsset.Id, audioAsset.Id, options, request.OutputFileName);

        await jobRepository.AddAsync(job, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await jobQueue.EnqueueAsync(job.Id, cancellationToken);

        return MapToDto(job);
    }

    public async Task<Result<MediaJobDto>> EnqueueExternalDownloadAsync(Guid ministryId, EnqueueExternalDownloadRequest request, CancellationToken cancellationToken = default)
    {
        if (!Uri.TryCreate(request.SourceUrl, UriKind.Absolute, out var sourceUri))
        {
            return Error.Validation("Communications.Job.InvalidUrl", "SourceUrl must be a valid HTTP or HTTPS URL.");
        }

        var job = MediaJob.CreateExternalDownload(ministryId, request.MediaProjectId, sourceUri, request.OutputFileName);

        await jobRepository.AddAsync(job, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await jobQueue.EnqueueAsync(job.Id, cancellationToken);

        return MapToDto(job);
    }

    private static MediaJobDto MapToDto(MediaJob job) => new(
        job.Id,
        job.MinistryId,
        job.MediaProjectId,
        job.JobType.ToString(),
        job.Status.ToString(),
        job.ProgressPercentage,
        job.SourceAssetId,
        job.SecondaryAssetId,
        job.OutputAssetId,
        job.ParametersJson,
        job.ErrorMessage,
        job.CreatedAtUtc,
        job.StartedAtUtc,
        job.CompletedAtUtc);
}
