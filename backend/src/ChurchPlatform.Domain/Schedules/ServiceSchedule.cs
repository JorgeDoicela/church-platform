using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Schedules;

public sealed class ServiceSchedule : AuditableEntity
{
    public const int MinDurationMinutes = 15;
    public const int MaxDurationMinutes = 720;

    public Guid MinistryId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Badge { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public DayOfWeek DayOfWeek { get; private set; }
    public TimeOnly StartTime { get; private set; }
    public TimeOnly? EndTime { get; private set; }
    public int DurationMinutes { get; private set; }
    public ScheduleModality Modality { get; private set; } = ScheduleModality.InPerson;
    public string Location { get; private set; } = string.Empty;
    public string? MeetingUrl { get; private set; }
    public string AudienceNote { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    public bool ShowInHeroSummary { get; private set; }
    public int DisplayOrder { get; private set; }

    private ServiceSchedule() { }

    public static ServiceSchedule Create(
        Guid ministryId,
        string title,
        string badge,
        string description,
        DayOfWeek dayOfWeek,
        TimeOnly startTime,
        TimeOnly? endTime,
        int? durationMinutes,
        ScheduleModality modality,
        string location,
        string? meetingUrl,
        string audienceNote,
        bool isActive = true,
        bool showInHeroSummary = false,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Schedules.InvalidMinistry", "El ministerio es obligatorio.");
        }

        var schedule = new ServiceSchedule
        {
            MinistryId = ministryId,
            IsActive = isActive
        };

        schedule.ApplyDetails(
            title,
            badge,
            description,
            dayOfWeek,
            startTime,
            endTime,
            durationMinutes,
            modality,
            location,
            meetingUrl,
            audienceNote,
            showInHeroSummary,
            displayOrder);

        return schedule;
    }

    public void Update(
        string title,
        string badge,
        string description,
        DayOfWeek dayOfWeek,
        TimeOnly startTime,
        TimeOnly? endTime,
        int? durationMinutes,
        ScheduleModality modality,
        string location,
        string? meetingUrl,
        string audienceNote,
        bool isActive,
        bool showInHeroSummary,
        int displayOrder)
    {
        ApplyDetails(
            title,
            badge,
            description,
            dayOfWeek,
            startTime,
            endTime,
            durationMinutes,
            modality,
            location,
            meetingUrl,
            audienceNote,
            showInHeroSummary,
            displayOrder);

        IsActive = isActive;
    }

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    public void SetDisplayOrder(int displayOrder)
    {
        if (displayOrder < 0)
        {
            throw new DomainException("Schedules.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        DisplayOrder = displayOrder;
    }

    private void ApplyDetails(
        string title,
        string badge,
        string description,
        DayOfWeek dayOfWeek,
        TimeOnly startTime,
        TimeOnly? endTime,
        int? durationMinutes,
        ScheduleModality modality,
        string location,
        string? meetingUrl,
        string audienceNote,
        bool showInHeroSummary,
        int displayOrder)
    {
        var cleanTitle = (title ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanTitle))
        {
            throw new DomainException("Schedules.TitleRequired", "El título del horario es obligatorio.");
        }

        if (cleanTitle.Length > 160)
        {
            throw new DomainException("Schedules.TitleTooLong", "El título no puede superar los 160 caracteres.");
        }

        var cleanBadge = (badge ?? string.Empty).Trim();
        if (cleanBadge.Length > 60)
        {
            throw new DomainException("Schedules.BadgeTooLong", "La etiqueta no puede superar los 60 caracteres.");
        }

        var cleanDescription = (description ?? string.Empty).Trim();
        if (cleanDescription.Length > 1000)
        {
            throw new DomainException("Schedules.DescriptionTooLong", "La descripción no puede superar los 1000 caracteres.");
        }

        if (!Enum.IsDefined(dayOfWeek))
        {
            throw new DomainException("Schedules.InvalidDayOfWeek", "El día de la semana no es válido.");
        }

        if (!Enum.IsDefined(modality))
        {
            throw new DomainException("Schedules.InvalidModality", "La modalidad de reunión no es válida.");
        }

        int resolvedDuration;
        if (endTime.HasValue)
        {
            if (endTime.Value <= startTime)
            {
                throw new DomainException(
                    "Schedules.InvalidTimeRange",
                    "La hora de finalización debe ser posterior a la hora de inicio.");
            }

            resolvedDuration = (int)Math.Round((endTime.Value - startTime).TotalMinutes);
        }
        else
        {
            resolvedDuration = durationMinutes ?? 90;
        }

        if (resolvedDuration < MinDurationMinutes || resolvedDuration > MaxDurationMinutes)
        {
            throw new DomainException(
                "Schedules.InvalidDuration",
                $"La duración debe estar entre {MinDurationMinutes} y {MaxDurationMinutes} minutos.");
        }

        var cleanLocation = (location ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanLocation))
        {
            throw new DomainException("Schedules.LocationRequired", "La ubicación o plataforma es obligatoria.");
        }

        if (cleanLocation.Length > 200)
        {
            throw new DomainException("Schedules.LocationTooLong", "La ubicación no puede superar los 200 caracteres.");
        }

        string? cleanMeetingUrl = null;
        if (!string.IsNullOrWhiteSpace(meetingUrl))
        {
            var trimmedUrl = meetingUrl.Trim();
            if (trimmedUrl.Length > 1000)
            {
                throw new DomainException("Schedules.MeetingUrlTooLong", "El enlace de reunión no puede superar los 1000 caracteres.");
            }

            if (!Uri.TryCreate(trimmedUrl, UriKind.Absolute, out var uri)
                || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            {
                throw new DomainException("Schedules.InvalidMeetingUrl", "El enlace de reunión debe ser una URL http o https válida.");
            }

            cleanMeetingUrl = trimmedUrl;
        }

        var cleanAudienceNote = (audienceNote ?? string.Empty).Trim();
        if (cleanAudienceNote.Length > 200)
        {
            throw new DomainException("Schedules.AudienceNoteTooLong", "La nota para asistentes no puede superar los 200 caracteres.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("Schedules.InvalidDisplayOrder", "El orden de visualización no puede ser negativo.");
        }

        Title = cleanTitle;
        Badge = cleanBadge;
        Description = cleanDescription;
        DayOfWeek = dayOfWeek;
        StartTime = startTime;
        EndTime = endTime;
        DurationMinutes = resolvedDuration;
        Modality = modality;
        Location = cleanLocation;
        MeetingUrl = cleanMeetingUrl;
        AudienceNote = cleanAudienceNote;
        ShowInHeroSummary = showInHeroSummary;
        DisplayOrder = displayOrder;
    }
}
