using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Sermons.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Sermons;

namespace ChurchPlatform.Application.Sermons.Services;

public interface ISermonService
{
    Task<Result<IReadOnlyList<SermonDto>>> ListByMinistryAsync(
        Guid ministryId,
        SermonStatus? status,
        Guid? seriesId,
        string? search,
        CancellationToken cancellationToken = default);

    Task<Result<SermonDto>> GetByIdAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default);
    Task<Result<SermonDto>> CreateAsync(Guid ministryId, CreateSermonRequest request, CancellationToken cancellationToken = default);
    Task<Result<SermonDto>> UpdateAsync(Guid ministryId, Guid sermonId, UpdateSermonRequest request, CancellationToken cancellationToken = default);
    Task<Result<SermonDto>> PublishAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default);
    Task<Result<SermonDto>> UnpublishAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default);
    Task<Result<SermonDto>> ArchiveAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default);
    Task<Result<SermonDto>> SetFeaturedAsync(Guid ministryId, Guid sermonId, bool isFeatured, CancellationToken cancellationToken = default);
    Task<Result> DeleteAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default);
    Task<Result<ResolveSermonVideoUrlResponse>> ResolveVideoUrlAsync(
        ResolveSermonVideoUrlRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<PublicSermonCatalogResponse>> ListPublicAsync(
        string? seriesSlug,
        string? speaker,
        string? bibleBook,
        string? tag,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<PublicFeaturedSermonsResponse>> GetPublicFeaturedAsync(int recentCount = 3, CancellationToken cancellationToken = default);
    Task<Result<PublicSermonDetailDto>> GetPublicBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<Result> RecordPublicViewAsync(Guid sermonId, CancellationToken cancellationToken = default);
}

public sealed class SermonService(
    ISermonRepository sermonRepository,
    ISermonSeriesRepository seriesRepository,
    IMinistryRepository ministryRepository,
    ISermonVideoMetadataProvider videoMetadataProvider,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider) : ISermonService
{
    public async Task<Result<IReadOnlyList<SermonDto>>> ListByMinistryAsync(
        Guid ministryId,
        SermonStatus? status,
        Guid? seriesId,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var items = await sermonRepository.ListByMinistryAsync(ministryId, status, seriesId, search, cancellationToken);
        return Result.Success<IReadOnlyList<SermonDto>>(items.Select(MapToAdminDto).ToList());
    }

    public async Task<Result<SermonDto>> GetByIdAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        return MapToAdminDto(sermon);
    }

    public async Task<Result<SermonDto>> CreateAsync(
        Guid ministryId,
        CreateSermonRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio especificado no existe.");
        }

        if (request.SeriesId.HasValue)
        {
            var series = await seriesRepository.GetByIdAsync(request.SeriesId.Value, cancellationToken);
            if (series is null || series.MinistryId != ministryId)
            {
                return Error.Validation("Sermon.InvalidSeries", "La serie seleccionada no existe en este ministerio.");
            }
        }

        var tagsJson = SerializeTags(request.Tags);

        var sermon = Sermon.Create(
            ministryId,
            request.Title,
            request.Summary,
            request.SpeakerName,
            request.SpeakerRole,
            request.PreachedOn,
            request.ScriptureReference,
            request.BibleBook,
            request.VideoUrl,
            request.AudioUrl,
            request.ThumbnailUrl,
            request.StudyGuideUrl,
            request.KeyQuote,
            request.NotesMarkdown,
            tagsJson,
            request.DurationSeconds,
            request.SeriesId,
            request.LiveBroadcastId,
            request.CustomSlug);

        await EnsureUniqueSlugAsync(sermon, cancellationToken);

        if (request.PublishImmediately)
        {
            sermon.Publish(dateTimeProvider.UtcNow);
            if (request.IsFeatured)
            {
                await unitOfWork.ExecuteInTransactionAsync(async ct =>
                {
                    await sermonRepository.ClearFeaturedInMinistryAsync(ministryId, null, ct);
                    sermon.SetFeatured(true);
                    await sermonRepository.AddAsync(sermon, ct);
                    await unitOfWork.SaveChangesAsync(ct);
                }, cancellationToken);

                var createdFeatured = await sermonRepository.GetByIdAsync(sermon.Id, cancellationToken) ?? sermon;
                return MapToAdminDto(createdFeatured);
            }
        }

        await sermonRepository.AddAsync(sermon, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var loaded = await sermonRepository.GetByIdAsync(sermon.Id, cancellationToken) ?? sermon;
        return MapToAdminDto(loaded);
    }

    public async Task<Result<SermonDto>> UpdateAsync(
        Guid ministryId,
        Guid sermonId,
        UpdateSermonRequest request,
        CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        if (request.SeriesId.HasValue)
        {
            var series = await seriesRepository.GetByIdAsync(request.SeriesId.Value, cancellationToken);
            if (series is null || series.MinistryId != ministryId)
            {
                return Error.Validation("Sermon.InvalidSeries", "La serie seleccionada no existe en este ministerio.");
            }
        }

        var tagsJson = SerializeTags(request.Tags);

        sermon.UpdateDetails(
            request.Title,
            request.Summary,
            request.SpeakerName,
            request.SpeakerRole,
            request.PreachedOn,
            request.ScriptureReference,
            request.BibleBook,
            request.VideoUrl,
            request.AudioUrl,
            request.ThumbnailUrl,
            request.StudyGuideUrl,
            request.KeyQuote,
            request.NotesMarkdown,
            tagsJson,
            request.DurationSeconds,
            request.SeriesId,
            request.LiveBroadcastId);

        if (request.IsFeatured && sermon.Status == SermonStatus.Published)
        {
            await unitOfWork.ExecuteInTransactionAsync(async ct =>
            {
                await sermonRepository.ClearFeaturedInMinistryAsync(ministryId, sermon.Id, ct);
                sermon.SetFeatured(true);
                await unitOfWork.SaveChangesAsync(ct);
            }, cancellationToken);
        }
        else
        {
            if (!request.IsFeatured && sermon.IsFeatured)
            {
                sermon.SetFeatured(false);
            }

            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        var loaded = await sermonRepository.GetByIdAsync(sermon.Id, cancellationToken) ?? sermon;
        return MapToAdminDto(loaded);
    }

    public async Task<Result<SermonDto>> PublishAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        sermon.Publish(dateTimeProvider.UtcNow);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(sermon);
    }

    public async Task<Result<SermonDto>> UnpublishAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        sermon.Unpublish();
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(sermon);
    }

    public async Task<Result<SermonDto>> ArchiveAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        sermon.Archive();
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(sermon);
    }

    public async Task<Result<SermonDto>> SetFeaturedAsync(
        Guid ministryId,
        Guid sermonId,
        bool isFeatured,
        CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        sermon.SetFeatured(isFeatured);

        if (isFeatured)
        {
            await unitOfWork.ExecuteInTransactionAsync(async ct =>
            {
                await sermonRepository.ClearFeaturedInMinistryAsync(ministryId, sermon.Id, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, cancellationToken);
        }
        else
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        return MapToAdminDto(sermon);
    }

    public async Task<Result> DeleteAsync(Guid ministryId, Guid sermonId, CancellationToken cancellationToken = default)
    {
        var sermon = await sermonRepository.GetByIdAsync(sermonId, cancellationToken);
        if (sermon is null || sermon.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado."));
        }

        sermonRepository.Remove(sermon);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<ResolveSermonVideoUrlResponse>> ResolveVideoUrlAsync(
        ResolveSermonVideoUrlRequest request,
        CancellationToken cancellationToken = default)
    {
        var resolved = await videoMetadataProvider.ResolveAsync(request.Url, cancellationToken);
        return new ResolveSermonVideoUrlResponse(
            resolved.Platform,
            resolved.NormalizedUrl,
            resolved.EmbedUrl,
            resolved.ExternalVideoId,
            resolved.SuggestedTitle,
            resolved.SuggestedAuthor,
            resolved.SuggestedThumbnailUrl,
            resolved.SupportsEmbed);
    }

    public async Task<Result<PublicSermonCatalogResponse>> ListPublicAsync(
        string? seriesSlug,
        string? speaker,
        string? bibleBook,
        string? tag,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safePageSize = Math.Clamp(pageSize, 1, 48);

        var (items, totalCount) = await sermonRepository.ListPublicAsync(
            seriesSlug, speaker, bibleBook, tag, search, safePage, safePageSize, cancellationToken);

        var seriesWithCounts = await seriesRepository.ListPublicWithCountsAsync(cancellationToken);
        var facets = await sermonRepository.GetPublicFacetsAsync(cancellationToken);

        var publicSeries = seriesWithCounts
            .Select(x => new PublicSermonSeriesDto(
                x.Series.Id,
                x.Series.Slug,
                x.Series.Title,
                x.Series.Description,
                x.Series.ScriptureRange,
                x.Series.CoverImageUrl,
                x.Series.Status,
                x.PublishedSermons))
            .ToList();

        return new PublicSermonCatalogResponse(
            items.Select(MapToPublicSummary).ToList(),
            totalCount,
            safePage,
            safePageSize,
            publicSeries,
            facets.Speakers,
            facets.BibleBooks);
    }

    public async Task<Result<PublicFeaturedSermonsResponse>> GetPublicFeaturedAsync(
        int recentCount = 3,
        CancellationToken cancellationToken = default)
    {
        var safeRecentCount = Math.Clamp(recentCount, 1, 12);
        var featured = await sermonRepository.GetPublicFeaturedAsync(cancellationToken);
        var recent = await sermonRepository.ListPublicRecentAsync(featured?.Id, safeRecentCount, cancellationToken);

        return new PublicFeaturedSermonsResponse(
            featured is not null ? MapToPublicSummary(featured) : null,
            recent.Select(MapToPublicSummary).ToList());
    }

    public async Task<Result<PublicSermonDetailDto>> GetPublicBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        var sermon = await sermonRepository.GetBySlugAsync(slug.Trim().ToLowerInvariant(), cancellationToken);
        if (sermon is null || sermon.Status != SermonStatus.Published)
        {
            return Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado.");
        }

        var related = await sermonRepository.ListRelatedPublicAsync(sermon.Id, sermon.SeriesId, 3, cancellationToken);

        return new PublicSermonDetailDto(
            sermon.Id,
            sermon.Slug,
            sermon.Title,
            sermon.Summary,
            sermon.SpeakerName,
            sermon.SpeakerRole,
            sermon.PreachedOn,
            sermon.ScriptureReference,
            sermon.BibleBook,
            sermon.Series?.Slug,
            sermon.Series?.Title,
            sermon.VideoPlatform,
            sermon.VideoUrl,
            sermon.VideoEmbedUrl,
            sermon.AudioUrl,
            sermon.ThumbnailUrl,
            sermon.StudyGuideUrl,
            sermon.KeyQuote,
            sermon.NotesMarkdown,
            DeserializeTags(sermon.TagsJson),
            sermon.DurationSeconds,
            sermon.IsFeatured,
            sermon.PublishedAtUtc,
            sermon.ViewCount,
            related.Select(MapToPublicSummary).ToList());
    }

    public async Task<Result> RecordPublicViewAsync(Guid sermonId, CancellationToken cancellationToken = default)
    {
        var updated = await sermonRepository.IncrementViewCountAsync(sermonId, cancellationToken);
        return updated
            ? Result.Success()
            : Result.Failure(Error.NotFound("Sermon.NotFound", "No se encontró el sermón solicitado."));
    }

    private async Task EnsureUniqueSlugAsync(Sermon sermon, CancellationToken cancellationToken)
    {
        if (!await sermonRepository.SlugExistsAsync(sermon.Slug, sermon.Id, cancellationToken))
        {
            return;
        }

        for (var attempt = 2; attempt <= 20; attempt++)
        {
            var candidate = $"{sermon.Slug}-{attempt}";
            if (!await sermonRepository.SlugExistsAsync(candidate, sermon.Id, cancellationToken))
            {
                sermon.EnsureUniqueSlugSuffix(attempt.ToString());
                return;
            }
        }

        sermon.EnsureUniqueSlugSuffix(Guid.NewGuid().ToString("N")[..6]);
    }

    private static string SerializeTags(IReadOnlyList<string>? tags)
    {
        if (tags is null || tags.Count == 0)
        {
            return "[]";
        }

        var normalized = tags
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim().ToLowerInvariant())
            .Where(t => t.Length <= 40)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(12)
            .ToArray();

        return JsonSerializer.Serialize(normalized);
    }

    private static IReadOnlyList<string> DeserializeTags(string tagsJson)
    {
        if (string.IsNullOrWhiteSpace(tagsJson))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<string[]>(tagsJson) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static SermonDto MapToAdminDto(Sermon sermon) => new(
        sermon.Id,
        sermon.MinistryId,
        sermon.SeriesId,
        sermon.Series?.Title,
        sermon.Series?.Slug,
        sermon.LiveBroadcastId,
        sermon.Slug,
        sermon.Title,
        sermon.Summary,
        sermon.SpeakerName,
        sermon.SpeakerRole,
        sermon.PreachedOn,
        sermon.ScriptureReference,
        sermon.BibleBook,
        sermon.VideoPlatform,
        sermon.VideoUrl,
        sermon.VideoEmbedUrl,
        sermon.AudioUrl,
        sermon.ThumbnailUrl,
        sermon.StudyGuideUrl,
        sermon.KeyQuote,
        sermon.NotesMarkdown,
        DeserializeTags(sermon.TagsJson),
        sermon.DurationSeconds,
        sermon.Status,
        sermon.IsFeatured,
        sermon.PublishedAtUtc,
        sermon.ViewCount,
        sermon.CreatedAtUtc,
        sermon.UpdatedAtUtc);

    private static PublicSermonSummaryDto MapToPublicSummary(Sermon sermon) => new(
        sermon.Id,
        sermon.Slug,
        sermon.Title,
        sermon.Summary,
        sermon.SpeakerName,
        sermon.SpeakerRole,
        sermon.PreachedOn,
        sermon.ScriptureReference,
        sermon.BibleBook,
        sermon.Series?.Slug,
        sermon.Series?.Title,
        sermon.VideoPlatform,
        sermon.VideoEmbedUrl,
        sermon.ThumbnailUrl,
        sermon.DurationSeconds,
        DeserializeTags(sermon.TagsJson),
        sermon.IsFeatured,
        sermon.ViewCount);
}
