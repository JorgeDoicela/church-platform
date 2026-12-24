using ChurchPlatform.Domain.Schedules;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IServiceScheduleRepository
{
    Task<ServiceSchedule?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceSchedule>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        ScheduleModality? modality,
        DayOfWeek? dayOfWeek,
        string? search,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceSchedule>> ListActivePublicAsync(CancellationToken cancellationToken = default);

    Task<int> GetMaxDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);

    Task AddAsync(ServiceSchedule schedule, CancellationToken cancellationToken = default);

    void Remove(ServiceSchedule schedule);
}
