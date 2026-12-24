using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Schedules;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class ServiceScheduleRepository(ApplicationDbContext dbContext) : IServiceScheduleRepository
{
    public Task<ServiceSchedule?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        dbContext.ServiceSchedules.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<ServiceSchedule>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        ScheduleModality? modality,
        DayOfWeek? dayOfWeek,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.ServiceSchedules
            .Where(x => x.MinistryId == ministryId);

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        if (modality.HasValue)
        {
            query = query.Where(x => x.Modality == modality.Value);
        }

        if (dayOfWeek.HasValue)
        {
            query = query.Where(x => x.DayOfWeek == dayOfWeek.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Title, term)
                || EF.Functions.ILike(x.Badge, term)
                || EF.Functions.ILike(x.Description, term)
                || EF.Functions.ILike(x.Location, term)
                || EF.Functions.ILike(x.AudienceNote, term));
        }

        return await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.DayOfWeek)
            .ThenBy(x => x.StartTime)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ServiceSchedule>> ListActivePublicAsync(CancellationToken cancellationToken = default) =>
        await dbContext.ServiceSchedules
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.DayOfWeek)
            .ThenBy(x => x.StartTime)
            .ToListAsync(cancellationToken);

    public async Task<int> GetMaxDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default) =>
        await dbContext.ServiceSchedules
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .Select(x => (int?)x.DisplayOrder)
            .MaxAsync(cancellationToken) ?? 0;

    public async Task AddAsync(ServiceSchedule schedule, CancellationToken cancellationToken = default) =>
        await dbContext.ServiceSchedules.AddAsync(schedule, cancellationToken);

    public void Remove(ServiceSchedule schedule) =>
        dbContext.ServiceSchedules.Remove(schedule);
}
