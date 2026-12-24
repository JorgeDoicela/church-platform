using System.IO.Compression;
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
    Task<Result<AssetFileDownload>> CreateBatchZipAsync(Guid ministryId, DownloadAssetsZipRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeleteAsync(Guid ministryId, Guid assetId, CancellationToken cancellationToken = default);
    Task<Result> DeleteBatchAsync(Guid ministryId, DeleteAssetsBatchRequest request, CancellationToken cancellationToken = default);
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
            return Error.Validation("Communications.Asset.InvalidSize", "El tamaño del archivo debe ser mayor que cero.");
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
            return Error.NotFound("Communications.Asset.NotFound", "No se encontró el archivo multimedia.");
        }

        if (asset.Status != MediaAssetStatus.Ready)
        {
            return Error.Conflict("Communications.Asset.NotReady", "El archivo aún no está listo para descargarse.");
        }

        var stream = await fileStorageService.OpenReadStreamAsync(asset.StorageKey, cancellationToken);
        if (stream is null)
        {
            return Error.NotFound("Communications.Asset.Expired", "El archivo multimedia temporal expiró o fue eliminado.");
        }

        return new AssetFileDownload(stream, asset.FileName, asset.ContentType);
    }

    public async Task<Result<AssetFileDownload>> CreateBatchZipAsync(
        Guid ministryId,
        DownloadAssetsZipRequest request,
        CancellationToken cancellationToken = default)
    {
        var distinctIds = request.AssetIds
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToArray();

        if (distinctIds.Length == 0)
        {
            return Error.Validation("Communications.Asset.EmptyBatch", "Debes indicar al menos un archivo para descargar.");
        }

        var assets = new List<MediaAsset>(distinctIds.Length);
        foreach (var assetId in distinctIds)
        {
            var asset = await assetRepository.GetByIdAsync(assetId, cancellationToken);
            if (asset is null || asset.MinistryId != ministryId || asset.Status != MediaAssetStatus.Ready)
            {
                return Error.NotFound("Communications.Asset.NotFound", $"El archivo '{assetId}' no está disponible.");
            }

            assets.Add(asset);
        }

        var tempZipPath = Path.Combine(Path.GetTempPath(), $"ibss-batch-{Guid.NewGuid():N}.zip");
        var usedEntryNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        try
        {
            await using (var writeStream = new FileStream(tempZipPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true))
            using (var archive = new ZipArchive(writeStream, ZipArchiveMode.Create, leaveOpen: false))
            {
                foreach (var asset in assets)
                {
                    await using var sourceStream = await fileStorageService.OpenReadStreamAsync(asset.StorageKey, cancellationToken);
                    if (sourceStream is null)
                    {
                        return Error.NotFound(
                            "Communications.Asset.Expired",
                            $"El archivo temporal '{asset.FileName}' expiró o ya fue purgado.");
                    }

                    var entryName = EnsureUniqueEntryName(Path.GetFileName(asset.FileName), usedEntryNames);
                    var entry = archive.CreateEntry(entryName, CompressionLevel.NoCompression);
                    await using var entryStream = entry.Open();
                    await sourceStream.CopyToAsync(entryStream, cancellationToken);
                }
            }

            var readStream = new FileStream(
                tempZipPath,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read,
                81920,
                FileOptions.Asynchronous | FileOptions.DeleteOnClose);

            var archiveName = SanitizeArchiveName(request.ArchiveName);
            return new AssetFileDownload(readStream, archiveName, "application/zip");
        }
        catch
        {
            if (File.Exists(tempZipPath))
            {
                File.Delete(tempZipPath);
            }

            throw;
        }
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        Guid assetId,
        CancellationToken cancellationToken = default)
    {
        var asset = await assetRepository.GetByIdAsync(assetId, cancellationToken);
        if (asset is null || asset.MinistryId != ministryId || asset.Status == MediaAssetStatus.Archived)
        {
            return Result.Failure(Error.NotFound("Communications.Asset.NotFound", "No se encontró el archivo multimedia."));
        }

        asset.Archive();
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await fileStorageService.DeleteAsync(asset.StorageKey, cancellationToken);

        return Result.Success();
    }

    public async Task<Result> DeleteBatchAsync(
        Guid ministryId,
        DeleteAssetsBatchRequest request,
        CancellationToken cancellationToken = default)
    {
        var distinctIds = request.AssetIds
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToArray();

        if (distinctIds.Length == 0)
        {
            return Result.Failure(Error.Validation("Communications.Asset.EmptyBatch", "Debes seleccionar al menos un archivo para eliminar."));
        }

        var storageKeysToDelete = new List<string>(distinctIds.Length);
        foreach (var assetId in distinctIds)
        {
            var asset = await assetRepository.GetByIdAsync(assetId, cancellationToken);
            if (asset is null || asset.MinistryId != ministryId || asset.Status == MediaAssetStatus.Archived)
            {
                continue;
            }

            asset.Archive();
            storageKeysToDelete.Add(asset.StorageKey);
        }

        if (storageKeysToDelete.Count == 0)
        {
            return Result.Failure(Error.NotFound("Communications.Asset.NotFound", "No se encontraron archivos válidos para eliminar."));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        foreach (var storageKey in storageKeysToDelete)
        {
            await fileStorageService.DeleteAsync(storageKey, cancellationToken);
        }

        return Result.Success();
    }

    private static string EnsureUniqueEntryName(string fileName, HashSet<string> usedNames)
    {
        var candidate = string.IsNullOrWhiteSpace(fileName) ? "media.mp4" : fileName;
        if (usedNames.Add(candidate))
        {
            return candidate;
        }

        var name = Path.GetFileNameWithoutExtension(candidate);
        var ext = Path.GetExtension(candidate);
        var counter = 2;
        while (!usedNames.Add($"{name}-{counter}{ext}"))
        {
            counter++;
        }

        return $"{name}-{counter}{ext}";
    }

    private static string SanitizeArchiveName(string? archiveName)
    {
        var raw = string.IsNullOrWhiteSpace(archiveName)
            ? $"lote-normalizado-{DateTime.UtcNow:yyyyMMdd-HHmm}.zip"
            : archiveName.Trim();

        var invalidChars = Path.GetInvalidFileNameChars();
        var cleaned = new string(raw.Where(c => !invalidChars.Contains(c)).ToArray());
        if (string.IsNullOrWhiteSpace(cleaned))
        {
            cleaned = "lote-normalizado.zip";
        }

        return cleaned.EndsWith(".zip", StringComparison.OrdinalIgnoreCase) ? cleaned : $"{cleaned}.zip";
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
