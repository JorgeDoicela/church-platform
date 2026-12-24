using System.ComponentModel.DataAnnotations;
using ChurchPlatform.Domain.Schedules;

namespace ChurchPlatform.Application.Schedules.DTOs;

public sealed record ServiceScheduleDto(
    Guid Id,
    Guid MinistryId,
    string Title,
    string Badge,
    string Description,
    int DayOfWeek,
    string StartTime,
    string? EndTime,
    int DurationMinutes,
    ScheduleModality Modality,
    string Location,
    string? MeetingUrl,
    string AudienceNote,
    bool IsActive,
    bool ShowInHeroSummary,
    int DisplayOrder,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record PublicServiceScheduleDto(
    Guid Id,
    string Title,
    string Badge,
    string Description,
    int DayOfWeek,
    string StartTime,
    string? EndTime,
    int DurationMinutes,
    ScheduleModality Modality,
    string Location,
    string? MeetingUrl,
    string AudienceNote,
    bool ShowInHeroSummary,
    int DisplayOrder);

public sealed record CreateServiceScheduleRequest(
    [Required, MaxLength(160)] string Title,
    [MaxLength(60)] string? Badge,
    [MaxLength(1000)] string? Description,
    [Range(0, 6)] int DayOfWeek,
    [Required] string StartTime,
    string? EndTime,
    [Range(ServiceSchedule.MinDurationMinutes, ServiceSchedule.MaxDurationMinutes)] int? DurationMinutes,
    ScheduleModality Modality,
    [Required, MaxLength(200)] string Location,
    [MaxLength(1000)] string? MeetingUrl,
    [MaxLength(200)] string? AudienceNote,
    bool IsActive = true,
    bool ShowInHeroSummary = false,
    [Range(0, 10000)] int? DisplayOrder = null);

public sealed record UpdateServiceScheduleRequest(
    [Required, MaxLength(160)] string Title,
    [MaxLength(60)] string? Badge,
    [MaxLength(1000)] string? Description,
    [Range(0, 6)] int DayOfWeek,
    [Required] string StartTime,
    string? EndTime,
    [Range(ServiceSchedule.MinDurationMinutes, ServiceSchedule.MaxDurationMinutes)] int? DurationMinutes,
    ScheduleModality Modality,
    [Required, MaxLength(200)] string Location,
    [MaxLength(1000)] string? MeetingUrl,
    [MaxLength(200)] string? AudienceNote,
    bool IsActive,
    bool ShowInHeroSummary,
    [Range(0, 10000)] int DisplayOrder);

public sealed record ReorderServiceSchedulesRequest(
    [Required] IReadOnlyList<Guid> OrderedIds);
