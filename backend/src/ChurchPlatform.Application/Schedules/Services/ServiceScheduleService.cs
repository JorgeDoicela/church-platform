using System.Globalization;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Schedules.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Schedules;

namespace ChurchPlatform.Application.Schedules.Services;

public interface IServiceScheduleService
{
    Task<Result<IReadOnlyList<ServiceScheduleDto>>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        ScheduleModality? modality,
        DayOfWeek? dayOfWeek,
        string? search,
        CancellationToken cancellationToken = default);

    Task<Result<ServiceScheduleDto>> GetByIdAsync(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default);

    Task<Result<ServiceScheduleDto>> CreateAsync(
        Guid ministryId,
        CreateServiceScheduleRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ServiceScheduleDto>> UpdateAsync(
        Guid ministryId,
        Guid scheduleId,
        UpdateServiceScheduleRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ServiceScheduleDto>> SetActiveAsync(
        Guid ministryId,
        Guid scheduleId,
        bool isActive,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<ServiceScheduleDto>>> ReorderAsync(
        Guid ministryId,
        ReorderServiceSchedulesRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteAsync(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<PublicServiceScheduleDto>>> ListPublicAsync(
        CancellationToken cancellationToken = default);
}

public sealed class ServiceScheduleService(
    IServiceScheduleRepository scheduleRepository,
    IMinistryRepository ministryRepository,
    IUnitOfWork unitOfWork) : IServiceScheduleService
{
    private static readonly string[] SupportedTimeFormats = ["HH:mm", "H:mm", "HH:mm:ss"];

    public async Task<Result<IReadOnlyList<ServiceScheduleDto>>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        ScheduleModality? modality,
        DayOfWeek? dayOfWeek,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var items = await scheduleRepository.ListByMinistryAsync(
            ministryId,
            isActive,
            modality,
            dayOfWeek,
            search,
            cancellationToken);

        return Result.Success<IReadOnlyList<ServiceScheduleDto>>(items.Select(MapToDto).ToList());
    }

    public async Task<Result<ServiceScheduleDto>> GetByIdAsync(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default)
    {
        var schedule = await scheduleRepository.GetByIdAsync(scheduleId, cancellationToken);
        if (schedule is null || schedule.MinistryId != ministryId)
        {
            return Error.NotFound("Schedules.NotFound", "No se encontró el horario solicitado.");
        }

        return MapToDto(schedule);
    }

    public async Task<Result<ServiceScheduleDto>> CreateAsync(
        Guid ministryId,
        CreateServiceScheduleRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio especificado no existe.");
        }

        if (!TryParseTime(request.StartTime, out var startTime))
        {
            return Error.Validation("Schedules.InvalidStartTime", "La hora de inicio debe tener el formato HH:mm.");
        }

        TimeOnly? endTime = null;
        if (!string.IsNullOrWhiteSpace(request.EndTime))
        {
            if (!TryParseTime(request.EndTime, out var parsedEnd))
            {
                return Error.Validation("Schedules.InvalidEndTime", "La hora de finalización debe tener el formato HH:mm.");
            }

            endTime = parsedEnd;
        }

        var displayOrder = request.DisplayOrder ?? (await scheduleRepository.GetMaxDisplayOrderAsync(ministryId, cancellationToken) + 1);

        var schedule = ServiceSchedule.Create(
            ministryId: ministryId,
            title: request.Title,
            badge: request.Badge ?? string.Empty,
            description: request.Description ?? string.Empty,
            dayOfWeek: (DayOfWeek)request.DayOfWeek,
            startTime: startTime,
            endTime: endTime,
            durationMinutes: request.DurationMinutes,
            modality: request.Modality,
            location: request.Location,
            meetingUrl: request.MeetingUrl,
            audienceNote: request.AudienceNote ?? string.Empty,
            isActive: request.IsActive,
            showInHeroSummary: request.ShowInHeroSummary,
            displayOrder: displayOrder);

        await scheduleRepository.AddAsync(schedule, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(schedule);
    }

    public async Task<Result<ServiceScheduleDto>> UpdateAsync(
        Guid ministryId,
        Guid scheduleId,
        UpdateServiceScheduleRequest request,
        CancellationToken cancellationToken = default)
    {
        var schedule = await scheduleRepository.GetByIdAsync(scheduleId, cancellationToken);
        if (schedule is null || schedule.MinistryId != ministryId)
        {
            return Error.NotFound("Schedules.NotFound", "No se encontró el horario solicitado.");
        }

        if (!TryParseTime(request.StartTime, out var startTime))
        {
            return Error.Validation("Schedules.InvalidStartTime", "La hora de inicio debe tener el formato HH:mm.");
        }

        TimeOnly? endTime = null;
        if (!string.IsNullOrWhiteSpace(request.EndTime))
        {
            if (!TryParseTime(request.EndTime, out var parsedEnd))
            {
                return Error.Validation("Schedules.InvalidEndTime", "La hora de finalización debe tener el formato HH:mm.");
            }

            endTime = parsedEnd;
        }

        schedule.Update(
            title: request.Title,
            badge: request.Badge ?? string.Empty,
            description: request.Description ?? string.Empty,
            dayOfWeek: (DayOfWeek)request.DayOfWeek,
            startTime: startTime,
            endTime: endTime,
            durationMinutes: request.DurationMinutes,
            modality: request.Modality,
            location: request.Location,
            meetingUrl: request.MeetingUrl,
            audienceNote: request.AudienceNote ?? string.Empty,
            isActive: request.IsActive,
            showInHeroSummary: request.ShowInHeroSummary,
            displayOrder: request.DisplayOrder);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(schedule);
    }

    public async Task<Result<ServiceScheduleDto>> SetActiveAsync(
        Guid ministryId,
        Guid scheduleId,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        var schedule = await scheduleRepository.GetByIdAsync(scheduleId, cancellationToken);
        if (schedule is null || schedule.MinistryId != ministryId)
        {
            return Error.NotFound("Schedules.NotFound", "No se encontró el horario solicitado.");
        }

        if (isActive)
        {
            schedule.Activate();
        }
        else
        {
            schedule.Deactivate();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToDto(schedule);
    }

    public async Task<Result<IReadOnlyList<ServiceScheduleDto>>> ReorderAsync(
        Guid ministryId,
        ReorderServiceSchedulesRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.OrderedIds is null || request.OrderedIds.Count == 0)
        {
            return Error.Validation("Schedules.EmptyOrder", "Debes especificar el orden de los horarios.");
        }

        var existing = await scheduleRepository.ListByMinistryAsync(
            ministryId,
            isActive: null,
            modality: null,
            dayOfWeek: null,
            search: null,
            cancellationToken);

        var lookup = existing.ToDictionary(s => s.Id);
        var seen = new HashSet<Guid>();
        var order = 1;

        foreach (var id in request.OrderedIds)
        {
            if (seen.Add(id) && lookup.TryGetValue(id, out var item))
            {
                item.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in existing.Where(s => !seen.Contains(s.Id)))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var refreshed = existing
            .OrderBy(s => s.DisplayOrder)
            .ThenBy(s => s.DayOfWeek)
            .ThenBy(s => s.StartTime)
            .Select(MapToDto)
            .ToList();

        return Result.Success<IReadOnlyList<ServiceScheduleDto>>(refreshed);
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default)
    {
        var schedule = await scheduleRepository.GetByIdAsync(scheduleId, cancellationToken);
        if (schedule is null || schedule.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Schedules.NotFound", "No se encontró el horario solicitado."));
        }

        scheduleRepository.Remove(schedule);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<PublicServiceScheduleDto>>> ListPublicAsync(
        CancellationToken cancellationToken = default)
    {
        var items = await scheduleRepository.ListActivePublicAsync(cancellationToken);
        return Result.Success<IReadOnlyList<PublicServiceScheduleDto>>(
            items.Select(MapToPublicDto).ToList());
    }

    private static bool TryParseTime(string? value, out TimeOnly time)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            time = default;
            return false;
        }

        return TimeOnly.TryParseExact(
            value.Trim(),
            SupportedTimeFormats,
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out time);
    }

    private static ServiceScheduleDto MapToDto(ServiceSchedule s) => new(
        s.Id,
        s.MinistryId,
        s.Title,
        s.Badge,
        s.Description,
        (int)s.DayOfWeek,
        s.StartTime.ToString("HH:mm", CultureInfo.InvariantCulture),
        s.EndTime?.ToString("HH:mm", CultureInfo.InvariantCulture),
        s.DurationMinutes,
        s.Modality,
        s.Location,
        s.MeetingUrl,
        s.AudienceNote,
        s.IsActive,
        s.ShowInHeroSummary,
        s.DisplayOrder,
        s.CreatedAtUtc,
        s.UpdatedAtUtc);

    private static PublicServiceScheduleDto MapToPublicDto(ServiceSchedule s) => new(
        s.Id,
        s.Title,
        s.Badge,
        s.Description,
        (int)s.DayOfWeek,
        s.StartTime.ToString("HH:mm", CultureInfo.InvariantCulture),
        s.EndTime?.ToString("HH:mm", CultureInfo.InvariantCulture),
        s.DurationMinutes,
        s.Modality,
        s.Location,
        s.MeetingUrl,
        s.AudienceNote,
        s.ShowInHeroSummary,
        s.DisplayOrder);
}
