using System.ComponentModel.DataAnnotations;

namespace ChurchPlatform.Application.Identity;

public sealed record LoginRequest(
    [Required(ErrorMessage = "El correo electrónico es obligatorio."), EmailAddress(ErrorMessage = "El correo electrónico no tiene un formato válido."), MaxLength(256, ErrorMessage = "El correo electrónico no puede superar los 256 caracteres.")] string Email,
    [Required(ErrorMessage = "La contraseña es obligatoria."), MaxLength(256, ErrorMessage = "La contraseña no puede superar los 256 caracteres.")] string Password);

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
