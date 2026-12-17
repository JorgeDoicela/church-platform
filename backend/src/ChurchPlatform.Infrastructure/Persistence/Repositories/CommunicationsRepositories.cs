using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Communications;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class MediaProjectRepository(ApplicationDbContext dbContext) : IMediaProjectRepository
{
    public Task<MediaProject?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return dbContext.MediaProjects.FirstOrDefaultAsync(p => p.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<MediaProject>> ListByMinistryAsync(Guid ministryId, bool includeArchived, CancellationToken cancellationToken = default)
    {
        var query = dbContext.MediaProjects
            .AsNoTracking()
            .Where(p => p.MinistryId == ministryId);

        if (!includeArchived)
        {
            query = query.Where(p => !p.IsArchived);
        }

        return await query
            .OrderByDescending(p => p.CreatedAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public Task AddAsync(MediaProject project, CancellationToken cancellationToken = default)
    {
        return dbContext.MediaProjects.AddAsync(project, cancellationToken).AsTask();
    }
}

public sealed class MediaAssetRepository(ApplicationDbContext dbContext) : IMediaAssetRepository
{
    public Task<MediaAsset?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return dbContext.MediaAssets.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<MediaAsset>> ListByIdsAsync(Guid ministryId, IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken = default)
    {
        if (ids.Count == 0)
        {
            return [];
        }

        return await dbContext.MediaAssets
            .AsNoTracking()
            .Where(a => a.MinistryId == ministryId && ids.Contains(a.Id))
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<MediaAsset>> ListByMinistryAsync(Guid ministryId, Guid? projectId, MediaAssetType? assetType, CancellationToken cancellationToken = default)
    {
        var query = dbContext.MediaAssets
            .AsNoTracking()
            .Where(a => a.MinistryId == ministryId && a.Status != MediaAssetStatus.Archived);

        if (projectId.HasValue)
        {
            query = query.Where(a => a.MediaProjectId == projectId.Value);
        }

        if (assetType.HasValue)
        {
            query = query.Where(a => a.AssetType == assetType.Value);
        }

        return await query
            .OrderByDescending(a => a.CreatedAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public Task AddAsync(MediaAsset asset, CancellationToken cancellationToken = default)
    {
        return dbContext.MediaAssets.AddAsync(asset, cancellationToken).AsTask();
    }
}

public sealed class MediaJobRepository(ApplicationDbContext dbContext) : IMediaJobRepository
{
    public Task<MediaJob?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return dbContext.MediaJobs
            .Include(j => j.SourceAsset)
            .Include(j => j.SecondaryAsset)
            .FirstOrDefaultAsync(j => j.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<MediaJob>> ListByMinistryAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default)
    {
        var query = dbContext.MediaJobs
            .AsNoTracking()
            .Where(j => j.MinistryId == ministryId);

        if (projectId.HasValue)
        {
            query = query.Where(j => j.MediaProjectId == projectId.Value);
        }

        return await query
            .OrderByDescending(j => j.CreatedAtUtc)
            .Take(100)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<MediaJob>> ListPendingOrInterruptedAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.MediaJobs
            .Where(j => j.Status == MediaJobStatus.Queued || j.Status == MediaJobStatus.Processing)
            .OrderBy(j => j.CreatedAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public Task AddAsync(MediaJob job, CancellationToken cancellationToken = default)
    {
        return dbContext.MediaJobs.AddAsync(job, cancellationToken).AsTask();
    }
}

public sealed class CoordinationTaskRepository(ApplicationDbContext dbContext) : ICoordinationTaskRepository
{
    public Task<CoordinationTask?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return dbContext.CoordinationTasks.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<CoordinationTask>> ListByMinistryAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default)
    {
        var query = dbContext.CoordinationTasks
            .AsNoTracking()
            .Where(t => t.MinistryId == ministryId);

        if (projectId.HasValue)
        {
            query = query.Where(t => t.MediaProjectId == projectId.Value);
        }

        return await query
            .OrderByDescending(t => t.Priority)
            .ThenBy(t => t.DueDateUtc)
            .ToArrayAsync(cancellationToken);
    }

    public Task AddAsync(CoordinationTask task, CancellationToken cancellationToken = default)
    {
        return dbContext.CoordinationTasks.AddAsync(task, cancellationToken).AsTask();
    }
}
