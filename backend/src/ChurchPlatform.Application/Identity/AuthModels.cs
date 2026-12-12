using System.ComponentModel.DataAnnotations;

namespace ChurchPlatform.Application.Identity;

public sealed record LoginRequest(
    [Required, EmailAddress, MaxLength(256)] string Email,
    [Required, MaxLength(256)] string Password);

public sealed record MinistryRoleSummaryDto(Guid? MinistryId, string? MinistryCode, string? MinistryName, string RoleName);

public sealed record UserProfileDto(
    Guid Id,
    string Email,
    string FullName,
    bool IsSuperAdmin,
    IReadOnlyCollection<string> Permissions,
    IReadOnlyCollection<MinistryRoleSummaryDto> Ministries);

public sealed record AuthResponse(
    string AccessToken,
    DateTimeOffset AccessTokenExpiresAtUtc,
    UserProfileDto User);
