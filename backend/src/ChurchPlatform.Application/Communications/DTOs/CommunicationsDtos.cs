using System.ComponentModel.DataAnnotations;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.DTOs;

public sealed record CreateMediaProjectRequest(
    [Required(ErrorMessage = "El nombre del proyecto es obligatorio."), MaxLength(150, ErrorMessage = "El nombre no puede superar los 150 caracteres.")] string Name,
    [MaxLength(1000, ErrorMessage = "La descripción no puede superar los 1000 caracteres.")] string Description,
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
    [Required(ErrorMessage = "El nombre del archivo es obligatorio."), MaxLength(255, ErrorMessage = "El nombre del archivo no puede superar los 255 caracteres.")] string FileName,
    [Required(ErrorMessage = "El tipo de contenido es obligatorio."), MaxLength(120, ErrorMessage = "El tipo de contenido no puede superar los 120 caracteres.")] string ContentType,
    [Range(1, 10L * 1024 * 1024 * 1024, ErrorMessage = "El tamaño del archivo debe ser mayor a 0 y menor a 10 GB.")] long SizeBytes,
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
    [Required(ErrorMessage = "Debes seleccionar al menos un archivo."), MinLength(1, ErrorMessage = "Debes seleccionar al menos un archivo."), MaxLength(50, ErrorMessage = "No puedes descargar más de 50 archivos por lote.")] IReadOnlyList<Guid> AssetIds,
    [MaxLength(120, ErrorMessage = "El nombre del archivo comprimido no puede superar los 120 caracteres.")] string? ArchiveName = null);

public sealed record DeleteAssetsBatchRequest(
    [Required(ErrorMessage = "Debes seleccionar al menos un archivo."), MinLength(1, ErrorMessage = "Debes seleccionar al menos un archivo."), MaxLength(50, ErrorMessage = "No puedes eliminar más de 50 archivos por lote.")] IReadOnlyList<Guid> AssetIds);

public sealed record EnqueueVideoCutRequest(
    Guid? MediaProjectId,
    [Required(ErrorMessage = "El archivo de origen es obligatorio.")] Guid SourceAssetId,
    [Range(0, double.MaxValue, ErrorMessage = "El segundo inicial debe ser mayor o igual a 0.")] double StartSeconds,
    [Range(0.1, double.MaxValue, ErrorMessage = "El segundo final debe ser mayor a 0.1.")] double EndSeconds,
    bool LosslessCopy,
    [Required(ErrorMessage = "El nombre del archivo de salida es obligatorio."), MaxLength(255, ErrorMessage = "El nombre del archivo de salida no puede superar los 255 caracteres.")] string OutputFileName);

public sealed record EnqueueAudioAlignRequest(
    Guid? MediaProjectId,
    [Required(ErrorMessage = "El archivo de video es obligatorio.")] Guid VideoAssetId,
    [Required(ErrorMessage = "El archivo de audio es obligatorio.")] Guid AudioAssetId,
    [Range(-600_000, 600_000, ErrorMessage = "El desfase debe estar entre -600,000 y +600,000 milisegundos.")] int OffsetMilliseconds,
    bool NormalizeLoudness,
    [Range(-36.0, -6.0, ErrorMessage = "El nivel objetivo LUFS debe estar entre -36.0 y -6.0.")] double TargetLufs,
    [Required(ErrorMessage = "El nombre del archivo de salida es obligatorio."), MaxLength(255, ErrorMessage = "El nombre del archivo de salida no puede superar los 255 caracteres.")] string OutputFileName);

public sealed record InspectExternalMediaRequest(
    [Required(ErrorMessage = "La URL del video es obligatoria."), Url(ErrorMessage = "La URL del video no tiene un formato válido."), MaxLength(2048, ErrorMessage = "La URL no puede superar los 2048 caracteres.")] string SourceUrl);

public sealed record ExternalMediaMetadataDto(
    string Platform,
    string Title,
    string? ChannelName,
    double? DurationSeconds,
    string? ThumbnailUrl,
    string SuggestedFileName,
    IReadOnlyList<int> AvailableHeights);

public sealed record EnqueueExternalDownloadRequest(
    Guid? MediaProjectId,
    [Required(ErrorMessage = "La URL de origen es obligatoria."), Url(ErrorMessage = "La URL de origen no tiene un formato válido."), MaxLength(2048, ErrorMessage = "La URL no puede superar los 2048 caracteres.")] string SourceUrl,
    [MaxLength(255, ErrorMessage = "El nombre del archivo de salida no puede superar los 255 caracteres.")] string? OutputFileName = null,
    ExternalDownloadMode Mode = ExternalDownloadMode.VideoMp4,
    VideoQualityPreset Quality = VideoQualityPreset.P1080,
    [MaxLength(300, ErrorMessage = "El título no puede superar los 300 caracteres.")] string? MediaTitle = null);

public sealed record EnqueueBatchAudioNormalizeRequest(
    Guid? MediaProjectId,
    [Required(ErrorMessage = "Debes seleccionar al menos un archivo."), MinLength(1, ErrorMessage = "Debes seleccionar al menos un archivo."), MaxLength(50, ErrorMessage = "No puedes procesar más de 50 archivos por lote.")] IReadOnlyList<Guid> SourceAssetIds,
    [Range(-36.0, -6.0, ErrorMessage = "El nivel objetivo LUFS debe estar entre -36.0 y -6.0.")] double TargetLufs = -14.0,
    [Range(-9.0, 0.0, ErrorMessage = "El límite de pico real debe estar entre -9.0 y 0.0 dBTP.")] double TruePeakDb = -1.5,
    [Range(1.0, 20.0, ErrorMessage = "El rango dinámico (LRA) debe estar entre 1.0 y 20.0 LU.")] double LoudnessRange = 11.0,
    [Range(96, 320, ErrorMessage = "La tasa de bits debe estar entre 96 y 320 kbps.")] int AudioBitrateKbps = 192,
    [MaxLength(64, ErrorMessage = "El sufijo de salida no puede superar los 64 caracteres.")] string OutputSuffix = "-norm");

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
    [Required(ErrorMessage = "El título de la tarea es obligatorio."), MaxLength(200, ErrorMessage = "El título no puede superar los 200 caracteres.")] string Title,
    [MaxLength(2000, ErrorMessage = "La descripción no puede superar los 2000 caracteres.")] string Description,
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
