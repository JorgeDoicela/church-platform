using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Sermons;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class SermonRepository(ApplicationDbContext dbContext) : ISermonRepository
{
    public Task<Sermon?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        dbContext.Sermons
            .Include(x => x.Series)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<Sermon?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default) =>
        dbContext.Sermons
            .AsNoTracking()
            .Include(x => x.Series)
            .FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default) =>
        dbContext.Sermons.AnyAsync(
            x => x.Slug == slug && (!excludeId.HasValue || x.Id != excludeId.Value),
            cancellationToken);

    public async Task<IReadOnlyList<Sermon>> ListByMinistryAsync(
        Guid ministryId,
        SermonStatus? status,
        Guid? seriesId,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.Sermons
            .AsNoTracking()
            .Include(x => x.Series)
            .Where(x => x.MinistryId == ministryId);

        if (status.HasValue)
        {
            query = query.Where(x => x.Status == status.Value);
        }

        if (seriesId.HasValue)
        {
            query = query.Where(x => x.SeriesId == seriesId.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Title, term) ||
                EF.Functions.ILike(x.SpeakerName, term) ||
                EF.Functions.ILike(x.ScriptureReference, term) ||
                EF.Functions.ILike(x.BibleBook, term));
        }

        return await query
            .OrderByDescending(x => x.IsFeatured)
            .ThenByDescending(x => x.PreachedOn)
            .ThenByDescending(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public async Task<(IReadOnlyList<Sermon> Items, int TotalCount)> ListPublicAsync(
        string? seriesSlug,
        string? speaker,
        string? bibleBook,
        string? tag,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.Sermons
            .AsNoTracking()
            .Include(x => x.Series)
            .Where(x => x.Status == SermonStatus.Published);

        if (!string.IsNullOrWhiteSpace(seriesSlug))
        {
            var cleanSlug = seriesSlug.Trim().ToLowerInvariant();
            query = query.Where(x => x.Series != null && x.Series.Slug == cleanSlug);
        }

        if (!string.IsNullOrWhiteSpace(speaker))
        {
            var cleanSpeaker = speaker.Trim();
            query = query.Where(x => EF.Functions.ILike(x.SpeakerName, cleanSpeaker));
        }

        if (!string.IsNullOrWhiteSpace(bibleBook))
        {
            var cleanBook = bibleBook.Trim();
            query = query.Where(x => EF.Functions.ILike(x.BibleBook, cleanBook));
        }

        if (!string.IsNullOrWhiteSpace(tag))
        {
            var tagJsonArray = JsonSerializer.Serialize(new[] { tag.Trim().ToLowerInvariant() });
            query = query.Where(x => EF.Functions.JsonContains(x.TagsJson, tagJsonArray));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Title, term) ||
                EF.Functions.ILike(x.Summary, term) ||
                EF.Functions.ILike(x.SpeakerName, term) ||
                EF.Functions.ILike(x.ScriptureReference, term) ||
                EF.Functions.ILike(x.BibleBook, term) ||
                (x.Series != null && EF.Functions.ILike(x.Series.Title, term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.PreachedOn)
            .ThenByDescending(x => x.PublishedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<PublicSermonFacets> GetPublicFacetsAsync(CancellationToken cancellationToken = default)
    {
        var published = dbContext.Sermons
            .AsNoTracking()
            .Where(x => x.Status == SermonStatus.Published);

        var speakers = await published
            .Where(x => x.SpeakerName != "")
            .Select(x => x.SpeakerName)
            .Distinct()
            .OrderBy(x => x)
            .ToListAsync(cancellationToken);

        var bibleBooks = await published
            .Where(x => x.BibleBook != "")
            .Select(x => x.BibleBook)
            .Distinct()
            .OrderBy(x => x)
            .ToListAsync(cancellationToken);

        return new PublicSermonFacets(speakers, bibleBooks);
    }

    public async Task<Sermon?> GetPublicFeaturedAsync(CancellationToken cancellationToken = default)
    {
        var featured = await dbContext.Sermons
            .AsNoTracking()
            .Include(x => x.Series)
            .Where(x => x.Status == SermonStatus.Published && x.IsFeatured)
            .OrderByDescending(x => x.PreachedOn)
            .ThenByDescending(x => x.PublishedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        if (featured is not null)
        {
            return featured;
        }

        return await dbContext.Sermons
            .AsNoTracking()
            .Include(x => x.Series)
            .Where(x => x.Status == SermonStatus.Published)
            .OrderByDescending(x => x.PreachedOn)
            .ThenByDescending(x => x.PublishedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Sermon>> ListPublicRecentAsync(
        Guid? excludeSermonId,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.Sermons
            .AsNoTracking()
            .Include(x => x.Series)
            .Where(x => x.Status == SermonStatus.Published);

        if (excludeSermonId.HasValue)
        {
            query = query.Where(x => x.Id != excludeSermonId.Value);
        }

        return await query
            .OrderByDescending(x => x.PreachedOn)
            .ThenByDescending(x => x.PublishedAtUtc)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Sermon>> ListRelatedPublicAsync(
        Guid excludeSermonId,
        Guid? seriesId,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var results = new List<Sermon>();

        if (seriesId.HasValue)
        {
            var sameSeries = await dbContext.Sermons
                .AsNoTracking()
                .Include(x => x.Series)
                .Where(x => x.Status == SermonStatus.Published && x.Id != excludeSermonId && x.SeriesId == seriesId.Value)
                .OrderByDescending(x => x.PreachedOn)
                .Take(limit)
                .ToListAsync(cancellationToken);

            results.AddRange(sameSeries);
        }

        if (results.Count < limit)
        {
            var excludeIds = results.Select(r => r.Id).Append(excludeSermonId).ToList();
            var fallback = await dbContext.Sermons
                .AsNoTracking()
                .Include(x => x.Series)
                .Where(x => x.Status == SermonStatus.Published && !excludeIds.Contains(x.Id))
                .OrderByDescending(x => x.PreachedOn)
                .Take(limit - results.Count)
                .ToListAsync(cancellationToken);

            results.AddRange(fallback);
        }

        return results;
    }

    public async Task ClearFeaturedInMinistryAsync(Guid ministryId, Guid? excludeSermonId, CancellationToken cancellationToken = default)
    {
        var query = dbContext.Sermons
            .Where(x => x.MinistryId == ministryId && x.IsFeatured);

        if (excludeSermonId.HasValue)
        {
            query = query.Where(x => x.Id != excludeSermonId.Value);
        }

        await query.ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsFeatured, false), cancellationToken);
    }

    public async Task<bool> IncrementViewCountAsync(Guid sermonId, CancellationToken cancellationToken = default)
    {
        var affected = await dbContext.Sermons
            .Where(x => x.Id == sermonId && x.Status == SermonStatus.Published)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.ViewCount, x => x.ViewCount + 1), cancellationToken);

        return affected > 0;
    }

    public Task AddAsync(Sermon sermon, CancellationToken cancellationToken = default) =>
        dbContext.Sermons.AddAsync(sermon, cancellationToken).AsTask();

    public void Remove(Sermon sermon) => dbContext.Sermons.Remove(sermon);
}

public sealed class SermonSeriesRepository(ApplicationDbContext dbContext) : ISermonSeriesRepository
{
    public Task<SermonSeries?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        dbContext.SermonSeries.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<SermonSeries?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default) =>
        dbContext.SermonSeries.AsNoTracking().FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default) =>
        dbContext.SermonSeries.AnyAsync(
            x => x.Slug == slug && (!excludeId.HasValue || x.Id != excludeId.Value),
            cancellationToken);

    public async Task<IReadOnlyList<(SermonSeries Series, int TotalSermons, int PublishedSermons)>> ListByMinistryWithCountsAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
    {
        var rows = await dbContext.SermonSeries
            .AsNoTracking()
            .Where(s => s.MinistryId == ministryId)
            .OrderBy(s => s.DisplayOrder)
            .ThenByDescending(s => s.CreatedAtUtc)
            .Select(s => new
            {
                Series = s,
                Total = dbContext.Sermons.Count(x => x.SeriesId == s.Id),
                Published = dbContext.Sermons.Count(x => x.SeriesId == s.Id && x.Status == SermonStatus.Published)
            })
            .ToListAsync(cancellationToken);

        return rows.Select(r => (r.Series, r.Total, r.Published)).ToList();
    }

    public async Task<IReadOnlyList<(SermonSeries Series, int PublishedSermons)>> ListPublicWithCountsAsync(
        CancellationToken cancellationToken = default)
    {
        var rows = await dbContext.SermonSeries
            .AsNoTracking()
            .Where(s => s.Status != SermonSeriesStatus.Archived)
            .OrderBy(s => s.DisplayOrder)
            .ThenByDescending(s => s.CreatedAtUtc)
            .Select(s => new
            {
                Series = s,
                Published = dbContext.Sermons.Count(x => x.SeriesId == s.Id && x.Status == SermonStatus.Published)
            })
            .Where(r => r.Published > 0)
            .ToListAsync(cancellationToken);

        return rows.Select(r => (r.Series, r.Published)).ToList();
    }

    public async Task DetachSermonsFromSeriesAsync(Guid seriesId, CancellationToken cancellationToken = default)
    {
        await dbContext.Sermons
            .Where(x => x.SeriesId == seriesId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.SeriesId, (Guid?)null), cancellationToken);
    }

    public Task AddAsync(SermonSeries series, CancellationToken cancellationToken = default) =>
        dbContext.SermonSeries.AddAsync(series, cancellationToken).AsTask();

    public void Remove(SermonSeries series) => dbContext.SermonSeries.Remove(series);
}
