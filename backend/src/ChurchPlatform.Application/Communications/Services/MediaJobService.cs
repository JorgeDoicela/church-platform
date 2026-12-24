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
    Task<Result<BatchMediaJobsResponse>> EnqueueBatchAudioNormalizeAsync(Guid ministryId, EnqueueBatchAudioNormalizeRequest request, CancellationToken cancellationToken = default);
    Task<Result<ExternalMediaMetadataDto>> InspectExternalMediaAsync(Guid ministryId, InspectExternalMediaRequest request, CancellationToken cancellationToken = default);
    Task<Result<MediaJobDto>> EnqueueExternalDownloadAsync(Guid ministryId, EnqueueExternalDownloadRequest request, CancellationToken cancellationToken = default);
}

public sealed class MediaJobService(
    IMediaJobRepository jobRepository,
    IMediaAssetRepository assetRepository,
    IMediaJobQueue jobQueue,
    IExternalMediaDownloader externalMediaDownloader,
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
            return Error.NotFound("Communications.Job.NotFound", "No se encontró el trabajo de procesamiento multimedia.");
        }

        return MapToDto(job);
    }

    public async Task<Result<MediaJobDto>> EnqueueVideoCutAsync(Guid ministryId, EnqueueVideoCutRequest request, CancellationToken cancellationToken = default)
    {
        var sourceAsset = await assetRepository.GetByIdAsync(request.SourceAssetId, cancellationToken);
        if (sourceAsset is null || sourceAsset.MinistryId != ministryId || sourceAsset.Status != MediaAssetStatus.Ready)
        {
            return Error.NotFound("Communications.Asset.SourceNotReady", "El archivo multimedia de origen no existe o no está listo.");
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
            return Error.NotFound("Communications.Asset.VideoNotReady", "El archivo de video de origen no existe o no está listo.");
        }

        if (audioAsset is null || audioAsset.MinistryId != ministryId || audioAsset.Status != MediaAssetStatus.Ready)
        {
            return Error.NotFound("Communications.Asset.AudioNotReady", "El archivo de audio de origen no existe o no está listo.");
        }

        var options = AudioAlignmentOptions.Create(request.OffsetMilliseconds, request.NormalizeLoudness, request.TargetLufs);
        var job = MediaJob.CreateAudioAlign(ministryId, request.MediaProjectId, videoAsset.Id, audioAsset.Id, options, request.OutputFileName);

        await jobRepository.AddAsync(job, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await jobQueue.EnqueueAsync(job.Id, cancellationToken);

        return MapToDto(job);
    }

    public async Task<Result<BatchMediaJobsResponse>> EnqueueBatchAudioNormalizeAsync(
        Guid ministryId,
        EnqueueBatchAudioNormalizeRequest request,
        CancellationToken cancellationToken = default)
    {
        var distinctIds = request.SourceAssetIds
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToArray();

        if (distinctIds.Length == 0)
        {
            return Error.Validation("Communications.Batch.Empty", "Debes seleccionar al menos un archivo de video o audio.");
        }

        var options = AudioNormalizationOptions.Create(
            request.TargetLufs,
            request.TruePeakDb,
            request.LoudnessRange,
            request.AudioBitrateKbps);

        var sanitizedSuffix = SanitizeSuffix(request.OutputSuffix);
        var loadedAssets = await assetRepository.ListByIdsAsync(ministryId, distinctIds, cancellationToken);
        var assetsById = loadedAssets.ToDictionary(a => a.Id);
        var resolvedAssets = new List<MediaAsset>(distinctIds.Length);

        foreach (var assetId in distinctIds)
        {
            if (!assetsById.TryGetValue(assetId, out var asset) || asset.Status != MediaAssetStatus.Ready)
            {
                return Error.NotFound(
                    "Communications.Asset.SourceNotReady",
                    $"El archivo '{assetId}' no existe o aún no está listo para procesarse.");
            }

            if (asset.AssetType is not (MediaAssetType.Video or MediaAssetType.Audio))
            {
                return Error.Validation(
                    "Communications.Asset.UnsupportedType",
                    $"El archivo '{asset.FileName}' debe ser de tipo Video o Audio para normalizar su volumen.");
            }

            resolvedAssets.Add(asset);
        }

        var batchId = Guid.NewGuid();
        var createdJobs = new List<MediaJob>(resolvedAssets.Count);

        foreach (var asset in resolvedAssets)
        {
            var outputFileName = BuildNormalizedFileName(asset.FileName, asset.AssetType, sanitizedSuffix);
            var job = MediaJob.CreateAudioNormalize(
                ministryId,
                request.MediaProjectId,
                asset.Id,
                asset.FileName,
                options,
                outputFileName,
                batchId);

            await jobRepository.AddAsync(job, cancellationToken);
            createdJobs.Add(job);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        foreach (var job in createdJobs)
        {
            await jobQueue.EnqueueAsync(job.Id, cancellationToken);
        }

        var dtos = createdJobs.Select(MapToDto).ToArray();
        return new BatchMediaJobsResponse(batchId, dtos.Length, dtos);
    }

    public async Task<Result<ExternalMediaMetadataDto>> InspectExternalMediaAsync(
        Guid ministryId,
        InspectExternalMediaRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!Uri.TryCreate(request.SourceUrl?.Trim(), UriKind.Absolute, out var sourceUri))
        {
            return Error.Validation("Communications.Job.InvalidUrl", "La URL del video debe ser una dirección HTTP o HTTPS válida.");
        }

        ExternalMediaDownloadOptions.Create(sourceUri, requireSupportedSocialPlatform: true);

        try
        {
            var metadata = await externalMediaDownloader.InspectAsync(sourceUri, cancellationToken);
            return new ExternalMediaMetadataDto(
                metadata.Platform.ToString(),
                metadata.Title,
                metadata.ChannelName,
                metadata.DurationSeconds,
                metadata.ThumbnailUrl,
                metadata.SuggestedFileName,
                metadata.AvailableHeights);
        }
        catch (InvalidOperationException ex)
        {
            return Error.Validation("Communications.ExternalMedia.InspectFailed", ex.Message);
        }
    }

    public async Task<Result<MediaJobDto>> EnqueueExternalDownloadAsync(Guid ministryId, EnqueueExternalDownloadRequest request, CancellationToken cancellationToken = default)
    {
        if (!Uri.TryCreate(request.SourceUrl?.Trim(), UriKind.Absolute, out var sourceUri))
        {
            return Error.Validation("Communications.Job.InvalidUrl", "La URL de origen debe ser una dirección HTTP o HTTPS válida.");
        }

        var options = ExternalMediaDownloadOptions.Create(sourceUri, request.Mode, request.Quality);
        var resolvedOutputFileName = ResolveExternalOutputFileName(request.OutputFileName, request.MediaTitle, options);

        var job = MediaJob.CreateExternalDownload(
            ministryId,
            request.MediaProjectId,
            sourceUri,
            resolvedOutputFileName,
            options,
            request.MediaTitle);

        await jobRepository.AddAsync(job, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await jobQueue.EnqueueAsync(job.Id, cancellationToken);

        return MapToDto(job);
    }

    private static string ResolveExternalOutputFileName(
        string? requestedFileName,
        string? mediaTitle,
        ExternalMediaDownloadOptions options)
    {
        var raw = !string.IsNullOrWhiteSpace(requestedFileName)
            ? requestedFileName.Trim()
            : !string.IsNullOrWhiteSpace(mediaTitle)
                ? mediaTitle.Trim()
                : $"{options.Platform.ToString().ToLowerInvariant()}-{DateTime.UtcNow:yyyyMMdd-HHmmss}";

        var invalidChars = Path.GetInvalidFileNameChars();
        var cleaned = new string(raw.Where(c => !invalidChars.Contains(c)).ToArray()).Trim();
        if (string.IsNullOrWhiteSpace(cleaned))
        {
            cleaned = $"{options.Platform.ToString().ToLowerInvariant()}-{DateTime.UtcNow:yyyyMMdd-HHmmss}";
        }

        var targetExt = options.GetTargetExtension();
        if (options.Platform is ExternalMediaPlatform.YouTube or ExternalMediaPlatform.Facebook)
        {
            var baseName = Path.GetFileNameWithoutExtension(cleaned);
            if (string.IsNullOrWhiteSpace(baseName))
            {
                baseName = cleaned;
            }

            if (baseName.Length > 140)
            {
                baseName = baseName[..140].Trim();
            }

            return $"{baseName}{targetExt}";
        }

        return Path.HasExtension(cleaned) ? cleaned : $"{cleaned}{targetExt}";
    }

    private static string SanitizeSuffix(string? suffix)
    {
        var raw = string.IsNullOrWhiteSpace(suffix) ? "-norm" : suffix.Trim();
        var invalidChars = Path.GetInvalidFileNameChars();
        var cleaned = new string(raw.Where(c => !invalidChars.Contains(c)).ToArray());
        return string.IsNullOrWhiteSpace(cleaned) ? "-norm" : cleaned;
    }

    private static string BuildNormalizedFileName(string sourceFileName, MediaAssetType assetType, string suffix)
    {
        var baseName = Path.GetFileNameWithoutExtension(sourceFileName);
        if (string.IsNullOrWhiteSpace(baseName))
        {
            baseName = "media";
        }

        var targetExtension = assetType == MediaAssetType.Video ? ".mp4" : ".m4a";
        return $"{baseName}{suffix}{targetExtension}";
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
