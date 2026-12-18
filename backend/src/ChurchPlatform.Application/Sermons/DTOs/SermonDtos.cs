using ChurchPlatform.Domain.Sermons;

namespace ChurchPlatform.Application.Sermons.DTOs;

public sealed record SermonSeriesDto(
    Guid Id,
    Guid MinistryId,
    string Slug,
    string Title,
    string Description,
    string ScriptureRange,
    string? CoverImageUrl,
    SermonSeriesStatus Status,
    int DisplayOrder,
    int TotalSermons,
    int PublishedSermons,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicSermonSeriesDto(
    Guid Id,
    string Slug,
    string Title,
    string Description,
    string ScriptureRange,
    string? CoverImageUrl,
    SermonSeriesStatus Status,
    int PublishedSermons);

public sealed record CreateSermonSeriesRequest(
    string Title,
    string? Description,
    string? ScriptureRange,
    string? CoverImageUrl,
    int DisplayOrder = 0,
    string? CustomSlug = null);

public sealed record UpdateSermonSeriesRequest(
    string Title,
    string? Description,
    string? ScriptureRange,
    string? CoverImageUrl,
    SermonSeriesStatus Status,
    int DisplayOrder = 0);

public sealed record SermonDto(
    Guid Id,
    Guid MinistryId,
    Guid? SeriesId,
    string? SeriesTitle,
    string? SeriesSlug,
    Guid? LiveBroadcastId,
    string Slug,
    string Title,
    string Summary,
    string SpeakerName,
    string SpeakerRole,
    DateOnly PreachedOn,
    string ScriptureReference,
    string BibleBook,
    SermonVideoPlatform VideoPlatform,
    string? VideoUrl,
    string? VideoEmbedUrl,
    string? AudioUrl,
    string? ThumbnailUrl,
    string? StudyGuideUrl,
    string KeyQuote,
    string NotesMarkdown,
    IReadOnlyList<string> Tags,
    int? DurationSeconds,
    SermonStatus Status,
    bool IsFeatured,
    DateTimeOffset? PublishedAtUtc,
    long ViewCount,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicSermonSummaryDto(
    Guid Id,
    string Slug,
    string Title,
    string Summary,
    string SpeakerName,
    string SpeakerRole,
    DateOnly PreachedOn,
    string ScriptureReference,
    string BibleBook,
    string? SeriesSlug,
    string? SeriesTitle,
    SermonVideoPlatform VideoPlatform,
    string? VideoEmbedUrl,
    string? ThumbnailUrl,
    int? DurationSeconds,
    IReadOnlyList<string> Tags,
    bool IsFeatured,
    long ViewCount);

public sealed record PublicSermonDetailDto(
    Guid Id,
    string Slug,
    string Title,
    string Summary,
    string SpeakerName,
    string SpeakerRole,
    DateOnly PreachedOn,
    string ScriptureReference,
    string BibleBook,
    string? SeriesSlug,
    string? SeriesTitle,
    SermonVideoPlatform VideoPlatform,
    string? VideoUrl,
    string? VideoEmbedUrl,
    string? AudioUrl,
    string? ThumbnailUrl,
    string? StudyGuideUrl,
    string KeyQuote,
    string NotesMarkdown,
    IReadOnlyList<string> Tags,
    int? DurationSeconds,
    bool IsFeatured,
    DateTimeOffset? PublishedAtUtc,
    long ViewCount,
    IReadOnlyList<PublicSermonSummaryDto> RelatedSermons);

public sealed record PublicSermonCatalogResponse(
    IReadOnlyList<PublicSermonSummaryDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    IReadOnlyList<PublicSermonSeriesDto> Series,
    IReadOnlyList<string> Speakers,
    IReadOnlyList<string> BibleBooks);

public sealed record PublicFeaturedSermonsResponse(
    PublicSermonSummaryDto? Featured,
    IReadOnlyList<PublicSermonSummaryDto> Recent);

public sealed record CreateSermonRequest(
    string Title,
    string? Summary,
    string SpeakerName,
    string? SpeakerRole,
    DateOnly PreachedOn,
    string? ScriptureReference,
    string? BibleBook,
    string? VideoUrl,
    string? AudioUrl,
    string? ThumbnailUrl,
    string? StudyGuideUrl,
    string? KeyQuote,
    string? NotesMarkdown,
    IReadOnlyList<string>? Tags,
    int? DurationSeconds,
    Guid? SeriesId = null,
    Guid? LiveBroadcastId = null,
    string? CustomSlug = null,
    bool PublishImmediately = false,
    bool IsFeatured = false);

public sealed record UpdateSermonRequest(
    string Title,
    string? Summary,
    string SpeakerName,
    string? SpeakerRole,
    DateOnly PreachedOn,
    string? ScriptureReference,
    string? BibleBook,
    string? VideoUrl,
    string? AudioUrl,
    string? ThumbnailUrl,
    string? StudyGuideUrl,
    string? KeyQuote,
    string? NotesMarkdown,
    IReadOnlyList<string>? Tags,
    int? DurationSeconds,
    Guid? SeriesId = null,
    Guid? LiveBroadcastId = null,
    bool IsFeatured = false);

public sealed record ResolveSermonVideoUrlRequest(string Url);

public sealed record ResolveSermonVideoUrlResponse(
    SermonVideoPlatform Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    string? SuggestedTitle,
    string? SuggestedAuthor,
    string? SuggestedThumbnailUrl,
    bool SupportsEmbed);

public sealed record UploadSermonImageResponse(
    string Url,
    string FileName,
    long SizeBytes,
    string ContentType);
