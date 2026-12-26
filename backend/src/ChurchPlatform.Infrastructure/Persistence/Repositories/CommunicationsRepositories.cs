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
