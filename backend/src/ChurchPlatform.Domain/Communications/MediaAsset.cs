using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public sealed class MediaAsset : AuditableEntity
{
    private MediaAsset() { }

    public Guid MinistryId { get; private set; }
    public Guid? MediaProjectId { get; private set; }
    public MediaProject? MediaProject { get; private set; }
    public string FileName { get; private set; } = string.Empty;
    public string StorageKey { get; private set; } = string.Empty;
    public string ContentType { get; private set; } = string.Empty;
    public long SizeBytes { get; private set; }
    public double? DurationSeconds { get; private set; }
    public MediaAssetType AssetType { get; private set; }
    public MediaAssetStatus Status { get; private set; }
    public string[] Tags { get; private set; } = [];

    public static MediaAsset CreatePending(
        Guid ministryId,
        Guid? mediaProjectId,
        string fileName,
        string storageKey,
        string contentType,
        long sizeBytes,
        MediaAssetType assetType,
        string[]? tags = null)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("MediaAsset.InvalidMinistry", "El identificador del ministerio es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(fileName))
        {
            throw new DomainException("MediaAsset.InvalidFileName", "El nombre del archivo es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(storageKey))
        {
            throw new DomainException("MediaAsset.InvalidStorageKey", "La clave de almacenamiento es obligatoria.");
        }

        if (sizeBytes < 0)
        {
            throw new DomainException("MediaAsset.InvalidSize", "El tamaño del archivo no puede ser negativo.");
        }

        return new MediaAsset
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            FileName = fileName.Trim(),
            StorageKey = storageKey.Trim(),
            ContentType = string.IsNullOrWhiteSpace(contentType) ? "application/octet-stream" : contentType.Trim(),
            SizeBytes = sizeBytes,
            AssetType = assetType,
            Status = MediaAssetStatus.PendingUpload,
            Tags = NormalizeTags(tags)
        };
    }

    public static MediaAsset CreateReady(
        Guid ministryId,
        Guid? mediaProjectId,
        string fileName,
        string storageKey,
        string contentType,
        long sizeBytes,
        double? durationSeconds,
        MediaAssetType assetType,
        string[]? tags = null)
    {
        var asset = CreatePending(ministryId, mediaProjectId, fileName, storageKey, contentType, sizeBytes, assetType, tags);
        asset.MarkAsReady(sizeBytes, durationSeconds);
        return asset;
    }

    public void MarkAsReady(long finalSizeBytes, double? durationSeconds)
    {
        if (finalSizeBytes < 0)
        {
            throw new DomainException("MediaAsset.InvalidSize", "El tamaño final del archivo no puede ser negativo.");
        }

        SizeBytes = finalSizeBytes;
        DurationSeconds = durationSeconds;
        Status = MediaAssetStatus.Ready;
    }

    public void MarkAsFailed() => Status = MediaAssetStatus.Failed;

    public void Archive() => Status = MediaAssetStatus.Archived;

    private static string[] NormalizeTags(string[]? tags)
    {
        if (tags is null || tags.Length == 0)
        {
            return [];
        }

        return tags
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim().ToLowerInvariant())
            .Distinct()
            .ToArray();
    }
}
