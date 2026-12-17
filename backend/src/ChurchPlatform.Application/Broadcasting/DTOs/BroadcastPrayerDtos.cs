using ChurchPlatform.Domain.Broadcasting;

namespace ChurchPlatform.Application.Broadcasting.DTOs;

public sealed record SubmitPrayerRequestRequest(
    string? RequesterName,
    bool IsAnonymous,
    string RequestText,
    string? ContactInfo = null,
    string? Website = null);

public sealed record UpdatePrayerRequestStatusRequest(PrayerRequestStatus Status);

public sealed record BroadcastPrayerRequestDto(
    Guid Id,
    Guid BroadcastId,
    string BroadcastTitle,
    string? RequesterName,
    bool IsAnonymous,
    string RequestText,
    string? ContactInfo,
    string Status,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? ReviewedAtUtc);
