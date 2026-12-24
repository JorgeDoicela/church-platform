using System.ComponentModel.DataAnnotations;

namespace ChurchPlatform.Application.Identity;

public sealed record LoginRequest(
    [Required(ErrorMessage = "El correo electrónico o usuario es obligatorio."), MaxLength(256, ErrorMessage = "El identificador no puede superar los 256 caracteres.")] string Email,
    [Required(ErrorMessage = "La contraseña es obligatoria."), MaxLength(256, ErrorMessage = "La contraseña no puede superar los 256 caracteres.")] string Password);

public sealed record MinistryRoleSummaryDto(Guid? MinistryId, string? MinistryCode, string? MinistryName, string RoleName);

public sealed record UserProfileDto(
    Guid Id,
    string Email,
    string Username,
    string FullName,
    bool IsSuperAdmin,
    IReadOnlyCollection<string> Permissions,
    IReadOnlyCollection<MinistryRoleSummaryDto> Ministries);

public sealed record AuthResponse(
    string AccessToken,
    DateTimeOffset AccessTokenExpiresAtUtc,
    UserProfileDto User);

public sealed record ForgotPasswordRequest(
    [Required(ErrorMessage = "El correo electrónico es obligatorio."), EmailAddress(ErrorMessage = "El correo electrónico no tiene un formato válido."), MaxLength(256, ErrorMessage = "El correo electrónico no puede superar los 256 caracteres.")] string Email);

public sealed record ForgotPasswordResponse(string Message);

public sealed record ResetPasswordRequest(
    [Required(ErrorMessage = "El token de recuperación es obligatorio."), MaxLength(256, ErrorMessage = "El token de recuperación no es válido.")] string Token,
    [Required(ErrorMessage = "La nueva contraseña es obligatoria."), MinLength(8, ErrorMessage = "La contraseña debe tener al menos 8 caracteres."), MaxLength(256, ErrorMessage = "La contraseña no puede superar los 256 caracteres.")] string NewPassword);

public sealed record ResetPasswordResponse(string Message);
