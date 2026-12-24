using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Schedules;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class SchedulesDomainTests
{
    private static readonly Guid MinistryId = Guid.NewGuid();

    [Fact]
    public void Create_WithEndTime_ComputesDurationAutomatically()
    {
        var schedule = ServiceSchedule.Create(
            ministryId: MinistryId,
            title: "Servicio Dominical — Primer Servicio",
            badge: "Primer servicio",
            description: "Adoración y predicación expositiva.",
            dayOfWeek: DayOfWeek.Sunday,
            startTime: new TimeOnly(8, 0),
            endTime: new TimeOnly(10, 0),
            durationMinutes: 60,
            modality: ScheduleModality.InPerson,
            location: "Auditorio Principal · IBSS",
            meetingUrl: null,
            audienceNote: "Todos bienvenidos",
            isActive: true,
            showInHeroSummary: true,
            displayOrder: 1);

        Assert.Equal(120, schedule.DurationMinutes);
        Assert.Equal(new TimeOnly(8, 0), schedule.StartTime);
        Assert.Equal(new TimeOnly(10, 0), schedule.EndTime);
        Assert.True(schedule.IsActive);
        Assert.True(schedule.ShowInHeroSummary);
    }

    [Fact]
    public void Create_WithEndTimeBeforeOrEqualStartTime_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() =>
            ServiceSchedule.Create(
                ministryId: MinistryId,
                title: "Servicio Inválido",
                badge: string.Empty,
                description: string.Empty,
                dayOfWeek: DayOfWeek.Sunday,
                startTime: new TimeOnly(11, 0),
                endTime: new TimeOnly(10, 0),
                durationMinutes: null,
                modality: ScheduleModality.InPerson,
                location: "Auditorio Principal",
                meetingUrl: null,
                audienceNote: string.Empty));

        Assert.Equal("Schedules.InvalidTimeRange", ex.Code);
    }

    [Fact]
    public void Create_WithInvalidMeetingUrl_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() =>
            ServiceSchedule.Create(
                ministryId: MinistryId,
                title: "Oración",
                badge: "Oración",
                description: string.Empty,
                dayOfWeek: DayOfWeek.Monday,
                startTime: new TimeOnly(20, 0),
                endTime: null,
                durationMinutes: 60,
                modality: ScheduleModality.Online,
                location: "Por Zoom",
                meetingUrl: "javascript:alert(1)",
                audienceNote: string.Empty));

        Assert.Equal("Schedules.InvalidMeetingUrl", ex.Code);
    }

    [Fact]
    public void Create_WithValidHttpsMeetingUrl_PreservesUrlAndTogglesActive()
    {
        var schedule = ServiceSchedule.Create(
            ministryId: MinistryId,
            title: "Reunión de Mujeres",
            badge: "Mujeres",
            description: "Reunión semanal por Zoom",
            dayOfWeek: DayOfWeek.Friday,
            startTime: new TimeOnly(18, 30),
            endTime: null,
            durationMinutes: 90,
            modality: ScheduleModality.Online,
            location: "Por Zoom",
            meetingUrl: "https://zoom.us/j/123456789",
            audienceNote: "Por Zoom");

        Assert.Equal("https://zoom.us/j/123456789", schedule.MeetingUrl);
        Assert.Equal(90, schedule.DurationMinutes);

        schedule.Deactivate();
        Assert.False(schedule.IsActive);

        schedule.Activate();
        Assert.True(schedule.IsActive);
    }

    [Fact]
    public void SetDisplayOrder_NegativeValue_ThrowsDomainException()
    {
        var schedule = ServiceSchedule.Create(
            ministryId: MinistryId,
            title: "Reunión de Jóvenes",
            badge: "Jóvenes",
            description: string.Empty,
            dayOfWeek: DayOfWeek.Saturday,
            startTime: new TimeOnly(15, 0),
            endTime: null,
            durationMinutes: 120,
            modality: ScheduleModality.InPerson,
            location: "Templo Principal · IBSS",
            meetingUrl: null,
            audienceNote: string.Empty);

        var ex = Assert.Throws<DomainException>(() => schedule.SetDisplayOrder(-1));
        Assert.Equal("Schedules.InvalidDisplayOrder", ex.Code);
    }
}
