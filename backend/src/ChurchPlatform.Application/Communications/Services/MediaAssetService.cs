using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.Services;

public interface IMediaAssetService
{
    Task<Result<IReadOnlyList<MediaAssetDto>>> ListAsync(Guid ministryId, Guid? projectId, MediaAssetType? assetType, CancellationToken cancellationToken = default);
    Task<Result<MediaAssetDto>> UploadAsync(Guid ministryId, UploadAssetStreamRequest request, Stream fileStream, CancellationToken cancellationToken = default);
    Task<Result<AssetFileDownload>> OpenDownloadAsync(Guid ministryId, Guid assetId, CancellationToken cancellationToken = default);
}

public sealed class MediaAssetService(
    IMediaAssetRepository assetRepository,
    IFileStorageService fileStorageService,
    IUnitOfWork unitOfWork) : IMediaAssetService
{
    public async Task<Result<IReadOnlyList<MediaAssetDto>>> ListAsync(
        Guid ministryId,
        Guid? projectId,
        MediaAssetType? assetType,
        CancellationToken cancellationToken = default)
    {
        var assets = await assetRepository.ListByMinistryAsync(ministryId, projectId, assetType, cancellationToken);
        var dtos = assets.Select(MapToDto).ToArray();
        return Result.Success<IReadOnlyList<MediaAssetDto>>(dtos);
    }

    public async Task<Result<MediaAssetDto>> UploadAsync(
        Guid ministryId,
        UploadAssetStreamRequest request,
        Stream fileStream,
        CancellationToken cancellationToken = default)
    {
        if (request.SizeBytes <= 0)
        {
            return Error.Validation("Communications.Asset.InvalidSize", "File size must be greater than zero.");
        }

        var safeFileName = Path.GetFileName(request.FileName).Replace(' ', '_');
        var storageKey = $"communications/{ministryId:N}/{DateTime.UtcNow:yyyy/MM}/{Guid.NewGuid():N}-{safeFileName}";

        await fileStorageService.SaveStreamAsync(fileStream, storageKey, cancellationToken);

        var asset = MediaAsset.CreateReady(
            ministryId,
            request.MediaProjectId,
            request.FileName,
            storageKey,
            request.ContentType,
            request.SizeBytes,
            durationSeconds: null,
            request.AssetType,
            request.Tags);

        await assetRepository.AddAsync(asset, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(asset);
    }

    public async Task<Result<AssetFileDownload>> OpenDownloadAsync(
        Guid ministryId,
        Guid assetId,
        CancellationToken cancellationToken = default)
    {
        var asset = await assetRepository.GetByIdAsync(assetId, cancellationToken);
        if (asset is null || asset.MinistryId != ministryId)
        {
            return Error.NotFound("Communications.Asset.NotFound", "Media asset was not found.");
        }

        if (asset.Status != MediaAssetStatus.Ready)
        {
            return Error.Conflict("Communications.Asset.NotReady", "Asset is not ready for download.");
        }

        var stream = await fileStorageService.OpenReadStreamAsync(asset.StorageKey, cancellationToken);
        if (stream is null)
        {
            return Error.NotFound("Communications.Asset.Expired", "Temporary media file has expired or was cleaned up.");
        }

        return new AssetFileDownload(stream, asset.FileName, asset.ContentType);
    }

    private static MediaAssetDto MapToDto(MediaAsset asset) => new(
        asset.Id,
        asset.MinistryId,
        asset.MediaProjectId,
        asset.FileName,
        asset.ContentType,
        asset.SizeBytes,
        asset.DurationSeconds,
        asset.AssetType.ToString(),
        asset.Status.ToString(),
        asset.Tags,
        asset.CreatedAtUtc);
}
