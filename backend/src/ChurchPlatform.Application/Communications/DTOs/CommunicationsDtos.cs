using System.ComponentModel.DataAnnotations;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.DTOs;

public sealed record CreateMediaProjectRequest(
    [Required, MaxLength(150)] string Name,
    [MaxLength(1000)] string Description,
    DateTimeOffset? EventDateUtc);

public sealed record MediaProjectDto(
    Guid Id,
    Guid MinistryId,
    string Name,
    string Description,
    DateTimeOffset? EventDateUtc,
    bool IsArchived,
    DateTimeOffset CreatedAtUtc);

public sealed record UploadAssetStreamRequest(
    Guid? MediaProjectId,
    [Required, MaxLength(255)] string FileName,
    [Required, MaxLength(120)] string ContentType,
    [Range(1, 10L * 1024 * 1024 * 1024)] long SizeBytes,
    MediaAssetType AssetType,
    string[]? Tags);

public sealed record MediaAssetDto(
    Guid Id,
    Guid MinistryId,
    Guid? MediaProjectId,
    string FileName,
    string ContentType,
    long SizeBytes,
    double? DurationSeconds,
    string AssetType,
    string Status,
    string[] Tags,
    DateTimeOffset CreatedAtUtc);

public sealed record AssetFileDownload(Stream Content, string FileName, string ContentType);

public sealed record DownloadAssetsZipRequest(
    [Required, MinLength(1), MaxLength(50)] IReadOnlyList<Guid> AssetIds,
    [MaxLength(120)] string? ArchiveName = null);

public sealed record EnqueueVideoCutRequest(
    Guid? MediaProjectId,
    [Required] Guid SourceAssetId,
    [Range(0, double.MaxValue)] double StartSeconds,
    [Range(0.1, double.MaxValue)] double EndSeconds,
    bool LosslessCopy,
    [Required, MaxLength(255)] string OutputFileName);

public sealed record EnqueueAudioAlignRequest(
    Guid? MediaProjectId,
    [Required] Guid VideoAssetId,
    [Required] Guid AudioAssetId,
    [Range(-600_000, 600_000)] int OffsetMilliseconds,
    bool NormalizeLoudness,
    [Range(-36.0, -6.0)] double TargetLufs,
    [Required, MaxLength(255)] string OutputFileName);

public sealed record EnqueueExternalDownloadRequest(
    Guid? MediaProjectId,
    [Required, Url] string SourceUrl,
    [Required, MaxLength(255)] string OutputFileName);

public sealed record EnqueueBatchAudioNormalizeRequest(
    Guid? MediaProjectId,
    [Required, MinLength(1), MaxLength(50)] IReadOnlyList<Guid> SourceAssetIds,
    [Range(-36.0, -6.0)] double TargetLufs = -14.0,
    [Range(-9.0, 0.0)] double TruePeakDb = -1.5,
    [Range(1.0, 20.0)] double LoudnessRange = 11.0,
    [Range(96, 320)] int AudioBitrateKbps = 192,
    [MaxLength(64)] string OutputSuffix = "-norm");

public sealed record BatchMediaJobsResponse(
    Guid BatchId,
    int TotalQueued,
    IReadOnlyList<MediaJobDto> Jobs);

public sealed record MediaJobDto(
    Guid Id,
    Guid MinistryId,
    Guid? MediaProjectId,
    string JobType,
    string Status,
    int ProgressPercentage,
    Guid? SourceAssetId,
    Guid? SecondaryAssetId,
    Guid? OutputAssetId,
    string ParametersJson,
    string? ErrorMessage,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? StartedAtUtc,
    DateTimeOffset? CompletedAtUtc);

public sealed record CreateCoordinationTaskRequest(
    Guid? MediaProjectId,
    [Required, MaxLength(200)] string Title,
    [MaxLength(2000)] string Description,
    TaskPriority Priority,
    Guid? AssignedUserId,
    DateTimeOffset? DueDateUtc);

public sealed record UpdateCoordinationTaskStatusRequest(CoordinationTaskStatus Status);

public sealed record CoordinationTaskDto(
    Guid Id,
    Guid MinistryId,
    Guid? MediaProjectId,
    string Title,
    string Description,
    string Status,
    string Priority,
    Guid? AssignedUserId,
    DateTimeOffset? DueDateUtc,
    DateTimeOffset CreatedAtUtc);
