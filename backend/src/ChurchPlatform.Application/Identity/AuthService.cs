using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;

namespace ChurchPlatform.Application.Identity;

public interface IAuthService
{
    Task<Result<AuthResponse>> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<Result<UserProfileDto>> GetCurrentUserProfileAsync(CancellationToken cancellationToken = default);
}

public sealed class AuthService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenGenerator jwtTokenGenerator,
    ICurrentUserService currentUserService) : IAuthService
{
    public async Task<Result<AuthResponse>> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return Error.Validation("Auth.ValidationFailed", "El correo electrónico y la contraseña son obligatorios.");
        }

        var normalizedIdentifier = request.Email.Trim().ToLowerInvariant();
        var user = await userRepository.GetByIdentifierWithRolesAsync(normalizedIdentifier, cancellationToken);

        if (user is null || !user.IsActive || !passwordHasher.Verify(request.Password, user.PasswordHash))
        {
            return Error.Unauthorized("Auth.InvalidCredentials", "Correo, usuario o contraseña incorrectos.");
        }

        var permissions = await userRepository.GetEffectivePermissionsAsync(user.Id, null, cancellationToken);
        var token = jwtTokenGenerator.GenerateAccessToken(user, permissions);

        return new AuthResponse(token.AccessToken, token.ExpiresAtUtc, MapProfile(user, permissions));
    }

    public async Task<Result<UserProfileDto>> GetCurrentUserProfileAsync(CancellationToken cancellationToken = default)
    {
        if (!currentUserService.IsAuthenticated || currentUserService.UserId is null)
        {
            return Error.Unauthorized("Auth.Unauthenticated", "El usuario no está autenticado.");
        }

        var user = await userRepository.GetByIdWithRolesAsync(currentUserService.UserId.Value, cancellationToken);
        if (user is null || !user.IsActive)
        {
            return Error.NotFound("Auth.UserNotFound", "No se encontró el usuario autenticado.");
        }

        var permissions = await userRepository.GetEffectivePermissionsAsync(user.Id, null, cancellationToken);
        return MapProfile(user, permissions);
    }

    internal static UserProfileDto MapProfile(User user, IReadOnlyCollection<string> permissions)
    {
        var ministries = user.MinistryRoles
            .Select(mr => new MinistryRoleSummaryDto(
                mr.MinistryId,
                mr.Ministry?.Code,
                mr.Ministry?.Name,
                mr.Role.Name))
            .ToArray();

        return new UserProfileDto(
            user.Id,
            user.Email,
            user.Username,
            user.FullName,
            user.IsSuperAdmin,
            permissions,
            ministries);
    }
}
