using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class LiveBroadcastRepository(ApplicationDbContext dbContext) : ILiveBroadcastRepository
{
    public Task<LiveBroadcast?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return dbContext.LiveBroadcasts
            .Include(b => b.PlatformLinks)
            .FirstOrDefaultAsync(b => b.Id == id, cancellationToken);
    }

    public Task<LiveBroadcast?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        return dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .FirstOrDefaultAsync(b => b.Slug == slug, cancellationToken);
    }

    public Task<bool> SlugExistsAsync(string slug, Guid? excludeBroadcastId = null, CancellationToken cancellationToken = default)
    {
        var query = dbContext.LiveBroadcasts
            .AsNoTracking()
            .Where(b => b.Slug == slug);

        if (excludeBroadcastId.HasValue)
        {
            query = query.Where(b => b.Id != excludeBroadcastId.Value);
        }

        return query.AnyAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<LiveBroadcast>> ListByMinistryAsync(
        Guid ministryId,
        BroadcastStatus? status,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .Where(b => b.MinistryId == ministryId);

        if (status.HasValue)
        {
            query = query.Where(b => b.Status == status.Value);
        }

        return await query
            .OrderByDescending(b => b.Status == BroadcastStatus.Live)
            .ThenByDescending(b => b.ScheduledStartUtc ?? b.CreatedAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public Task<LiveBroadcast?> GetActiveLivePublicAsync(CancellationToken cancellationToken = default)
    {
        return dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .Where(b => b.Status == BroadcastStatus.Live)
            .OrderByDescending(b => b.IsFeatured)
            .ThenByDescending(b => b.ActualStartUtc ?? b.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<LiveBroadcast>> ListAllActiveLiveAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .Where(b => b.Status == BroadcastStatus.Live)
            .ToArrayAsync(cancellationToken);
    }

    public Task<LiveBroadcast?> GetNextScheduledPublicAsync(DateTimeOffset nowUtc, CancellationToken cancellationToken = default)
    {
        return dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .Where(b => b.Status == BroadcastStatus.Scheduled && b.ScheduledStartUtc != null && b.ScheduledStartUtc >= nowUtc.AddHours(-2))
            .OrderBy(b => b.ScheduledStartUtc)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public Task<LiveBroadcast?> GetLatestEndedPublicAsync(CancellationToken cancellationToken = default)
    {
        return dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .Where(b => b.Status == BroadcastStatus.Ended || b.Status == BroadcastStatus.Archived)
            .OrderByDescending(b => b.IsFeatured)
            .ThenByDescending(b => b.EndedAtUtc ?? b.ActualStartUtc ?? b.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<(IReadOnlyList<LiveBroadcast> Items, int TotalCount)> ListPublicArchiveAsync(
        string? series,
        string? speaker,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.LiveBroadcasts
            .AsNoTracking()
            .Include(b => b.PlatformLinks)
            .Where(b => b.Status == BroadcastStatus.Ended || b.Status == BroadcastStatus.Archived);

        if (!string.IsNullOrWhiteSpace(series))
        {
            var pattern = $"%{series.Trim()}%";
            query = query.Where(b => EF.Functions.ILike(b.SeriesName, pattern));
        }

        if (!string.IsNullOrWhiteSpace(speaker))
        {
            var pattern = $"%{speaker.Trim()}%";
            query = query.Where(b => EF.Functions.ILike(b.SpeakerName, pattern));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(b =>
                EF.Functions.ILike(b.Title, pattern) ||
                EF.Functions.ILike(b.Description, pattern) ||
                EF.Functions.ILike(b.SpeakerName, pattern) ||
                EF.Functions.ILike(b.SeriesName, pattern) ||
                EF.Functions.ILike(b.ScriptureReference, pattern));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(b => b.EndedAtUtc ?? b.ActualStartUtc ?? b.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToArrayAsync(cancellationToken);

        return (items, totalCount);
    }

    public Task AddAsync(LiveBroadcast broadcast, CancellationToken cancellationToken = default)
    {
        return dbContext.LiveBroadcasts.AddAsync(broadcast, cancellationToken).AsTask();
    }

    public void Remove(LiveBroadcast broadcast)
    {
        dbContext.LiveBroadcasts.Remove(broadcast);
    }
}

public sealed class BroadcastAnalyticsRepository(ApplicationDbContext dbContext) : IBroadcastAnalyticsRepository
{
    public Task AddSnapshotAsync(BroadcastMetricSnapshot snapshot, CancellationToken cancellationToken = default)
    {
        return dbContext.BroadcastMetricSnapshots.AddAsync(snapshot, cancellationToken).AsTask();
    }

    public Task AddEventAsync(BroadcastEngagementEvent engagementEvent, CancellationToken cancellationToken = default)
    {
        return dbContext.BroadcastEngagementEvents.AddAsync(engagementEvent, cancellationToken).AsTask();
    }

    public async Task<IReadOnlyList<BroadcastMetricSnapshot>> ListSnapshotsByBroadcastAsync(
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.BroadcastMetricSnapshots
            .AsNoTracking()
            .Where(s => s.BroadcastId == broadcastId)
            .OrderBy(s => s.CapturedAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<BroadcastEngagementEvent>> ListEventsByBroadcastAsync(
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.BroadcastEngagementEvents
            .AsNoTracking()
            .Where(e => e.BroadcastId == broadcastId)
            .OrderBy(e => e.OccurredAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<BroadcastMetricSnapshot>> ListSnapshotsByBroadcastIdsAsync(
        IReadOnlyCollection<Guid> broadcastIds,
        CancellationToken cancellationToken = default)
    {
        if (broadcastIds.Count == 0)
        {
            return [];
        }

        return await dbContext.BroadcastMetricSnapshots
            .AsNoTracking()
            .Where(s => broadcastIds.Contains(s.BroadcastId))
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<BroadcastEngagementEvent>> ListEventsByBroadcastIdsAsync(
        IReadOnlyCollection<Guid> broadcastIds,
        CancellationToken cancellationToken = default)
    {
        if (broadcastIds.Count == 0)
        {
            return [];
        }

        return await dbContext.BroadcastEngagementEvents
            .AsNoTracking()
            .Where(e => broadcastIds.Contains(e.BroadcastId))
            .ToArrayAsync(cancellationToken);
    }
}

public sealed class BroadcastPrayerRepository(ApplicationDbContext dbContext) : IBroadcastPrayerRepository
{
    public Task AddAsync(BroadcastPrayerRequest prayerRequest, CancellationToken cancellationToken = default)
    {
        return dbContext.BroadcastPrayerRequests.AddAsync(prayerRequest, cancellationToken).AsTask();
    }

    public Task<BroadcastPrayerRequest?> GetByIdAsync(Guid prayerId, CancellationToken cancellationToken = default)
    {
        return dbContext.BroadcastPrayerRequests
            .Include(p => p.Broadcast)
            .FirstOrDefaultAsync(p => p.Id == prayerId, cancellationToken);
    }

    public async Task<IReadOnlyList<BroadcastPrayerRequest>> ListByMinistryAsync(
        Guid ministryId,
        Guid? broadcastId,
        PrayerRequestStatus? status,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.BroadcastPrayerRequests
            .AsNoTracking()
            .Include(p => p.Broadcast)
            .Where(p => p.Broadcast.MinistryId == ministryId);

        if (broadcastId.HasValue)
        {
            query = query.Where(p => p.BroadcastId == broadcastId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(p => p.Status == status.Value);
        }

        return await query
            .OrderByDescending(p => p.CreatedAtUtc)
            .Take(200)
            .ToArrayAsync(cancellationToken);
    }
}
