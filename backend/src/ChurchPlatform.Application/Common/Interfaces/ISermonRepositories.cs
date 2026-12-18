using ChurchPlatform.Domain.Sermons;

namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record PublicSermonFacets(
    IReadOnlyList<string> Speakers,
    IReadOnlyList<string> BibleBooks);

public sealed record ResolvedSermonVideoMetadata(
    SermonVideoPlatform Platform,
    string NormalizedUrl,
    string? EmbedUrl,
    string? ExternalVideoId,
    string? SuggestedTitle,
    string? SuggestedAuthor,
    string? SuggestedThumbnailUrl,
    bool SupportsEmbed);

public interface ISermonVideoMetadataProvider
{
    Task<ResolvedSermonVideoMetadata> ResolveAsync(string rawUrl, CancellationToken cancellationToken = default);
}

public interface ISermonRepository
{
    Task<Sermon?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Sermon?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Sermon>> ListByMinistryAsync(
        Guid ministryId,
        SermonStatus? status,
        Guid? seriesId,
        string? search,
        CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<Sermon> Items, int TotalCount)> ListPublicAsync(
        string? seriesSlug,
        string? speaker,
        string? bibleBook,
        string? tag,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<PublicSermonFacets> GetPublicFacetsAsync(CancellationToken cancellationToken = default);

    Task<Sermon?> GetPublicFeaturedAsync(CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Sermon>> ListPublicRecentAsync(
        Guid? excludeSermonId,
        int limit,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Sermon>> ListRelatedPublicAsync(
        Guid excludeSermonId,
        Guid? seriesId,
        int limit,
        CancellationToken cancellationToken = default);

    Task ClearFeaturedInMinistryAsync(Guid ministryId, Guid? excludeSermonId, CancellationToken cancellationToken = default);
    Task<bool> IncrementViewCountAsync(Guid sermonId, CancellationToken cancellationToken = default);

    Task AddAsync(Sermon sermon, CancellationToken cancellationToken = default);
    void Remove(Sermon sermon);
}

public interface ISermonSeriesRepository
{
    Task<SermonSeries?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<SermonSeries?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<(SermonSeries Series, int TotalSermons, int PublishedSermons)>> ListByMinistryWithCountsAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<(SermonSeries Series, int PublishedSermons)>> ListPublicWithCountsAsync(
        CancellationToken cancellationToken = default);

    Task DetachSermonsFromSeriesAsync(Guid seriesId, CancellationToken cancellationToken = default);

    Task AddAsync(SermonSeries series, CancellationToken cancellationToken = default);
    void Remove(SermonSeries series);
}
