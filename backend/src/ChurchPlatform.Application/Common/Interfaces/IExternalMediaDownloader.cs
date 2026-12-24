using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record ExternalMediaMetadata(
    ExternalMediaPlatform Platform,
    string Title,
    string? ChannelName,
    double? DurationSeconds,
    string? ThumbnailUrl,
    string SuggestedFileName,
    IReadOnlyList<int> AvailableHeights);

public sealed record ExternalMediaDownloadCommand(
    Uri SourceUrl,
    ExternalMediaPlatform Platform,
    ExternalDownloadMode Mode,
    VideoQualityPreset Quality,
    string OutputFileName,
    string WorkDirectory);

public sealed record ExternalMediaDownloadResult(
    string LocalFilePath,
    string ResolvedFileName,
    string ContentType,
    MediaAssetType AssetType,
    double? DurationSeconds);

public interface IExternalMediaDownloader
{
    Task<ExternalMediaMetadata> InspectAsync(Uri sourceUrl, CancellationToken cancellationToken = default);

    Task<ExternalMediaDownloadResult> DownloadAsync(
        ExternalMediaDownloadCommand command,
        Func<int, Task> onProgress,
        CancellationToken cancellationToken = default);
}
