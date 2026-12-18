using System.Security.Cryptography;
using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;

namespace ChurchPlatform.Application.Identity;

public interface IPasskeyService
{
    Task<Result<PasskeyChallengeResponse>> BeginRegistrationAsync(CancellationToken cancellationToken = default);
    Task<Result<PasskeySummaryDto>> CompleteRegistrationAsync(PasskeyRegisterVerifyRequest request, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<PasskeySummaryDto>>> ListCurrentUserPasskeysAsync(CancellationToken cancellationToken = default);
    Task<Result<PasskeySummaryDto>> RenamePasskeyAsync(Guid passkeyId, RenamePasskeyRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeletePasskeyAsync(Guid passkeyId, CancellationToken cancellationToken = default);

    Task<Result<PasskeyChallengeResponse>> BeginLoginAsync(PasskeyLoginOptionsRequest? request, CancellationToken cancellationToken = default);
    Task<Result<AuthResponse>> CompleteLoginAsync(PasskeyLoginVerifyRequest request, CancellationToken cancellationToken = default);
}

public sealed class PasskeyService(
    IUserRepository userRepository,
    IPasskeyRepository passkeyRepository,
    IWebAuthnProvider webAuthnProvider,
    IWebAuthnChallengeStore challengeStore,
    IJwtTokenGenerator jwtTokenGenerator,
    ICurrentUserService currentUserService,
    IDateTimeProvider dateTimeProvider,
    IUnitOfWork unitOfWork) : IPasskeyService
{
    private static readonly TimeSpan ChallengeTtl = TimeSpan.FromMinutes(3);

    public async Task<Result<PasskeyChallengeResponse>> BeginRegistrationAsync(CancellationToken cancellationToken = default)
    {
        if (!currentUserService.IsAuthenticated || currentUserService.UserId is null)
        {
            return Error.Unauthorized("Passkey.Unauthenticated", "Se requiere iniciar sesión para registrar una llave de acceso.");
        }

        var user = await userRepository.GetByIdWithRolesAsync(currentUserService.UserId.Value, cancellationToken);
        if (user is null || !user.IsActive)
        {
            return Error.NotFound("Passkey.UserNotFound", "El usuario autenticado no existe o está inactivo.");
        }

        var existingPasskeys = await passkeyRepository.ListByUserIdAsync(user.Id, cancellationToken);
        var optionsJson = webAuthnProvider.CreateRegistrationOptionsJson(user, existingPasskeys);

        var challengeId = GenerateChallengeId();
        challengeStore.Store(BuildRegistrationChallengeKey(user.Id, challengeId), optionsJson, ChallengeTtl);

        using var document = JsonDocument.Parse(optionsJson);
        return new PasskeyChallengeResponse(challengeId, document.RootElement.Clone());
    }

    public async Task<Result<PasskeySummaryDto>> CompleteRegistrationAsync(
        PasskeyRegisterVerifyRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!currentUserService.IsAuthenticated || currentUserService.UserId is null)
        {
            return Error.Unauthorized("Passkey.Unauthenticated", "Se requiere iniciar sesión para registrar una llave de acceso.");
        }

        if (string.IsNullOrWhiteSpace(request.ChallengeId))
        {
            return Error.Validation("Passkey.InvalidChallenge", "El identificador del desafío es obligatorio.");
        }

        var userId = currentUserService.UserId.Value;
        var cacheKey = BuildRegistrationChallengeKey(userId, request.ChallengeId);
        if (!challengeStore.TryConsume(cacheKey, out var originalOptionsJson))
        {
            return Error.Validation("Passkey.ChallengeExpired", "El desafío de registro expiró o ya fue utilizado.");
        }

        var verification = await webAuthnProvider.VerifyRegistrationAsync(
            originalOptionsJson,
            request.Credential,
            async (credentialId, ct) => !await passkeyRepository.ExistsByCredentialIdAsync(credentialId, ct),
            cancellationToken);

        if (verification.IsFailure)
        {
            return verification.Error;
        }

        var verified = verification.Value;
        var passkey = UserPasskey.Create(
            userId,
            verified.CredentialId,
            verified.PublicKey,
            verified.UserHandle,
            verified.SignCount,
            verified.AaGuid,
            verified.CredType,
            request.DeviceName,
            verified.Transports,
            verified.IsBackedUp);

        await passkeyRepository.AddAsync(passkey, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapSummary(passkey);
    }

    public async Task<Result<IReadOnlyList<PasskeySummaryDto>>> ListCurrentUserPasskeysAsync(CancellationToken cancellationToken = default)
    {
        if (!currentUserService.IsAuthenticated || currentUserService.UserId is null)
        {
            return Error.Unauthorized("Passkey.Unauthenticated", "Se requiere iniciar sesión.");
        }

        var passkeys = await passkeyRepository.ListByUserIdAsync(currentUserService.UserId.Value, cancellationToken);
        return passkeys.Select(MapSummary).ToArray();
    }

    public async Task<Result<PasskeySummaryDto>> RenamePasskeyAsync(
        Guid passkeyId,
        RenamePasskeyRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!currentUserService.IsAuthenticated || currentUserService.UserId is null)
        {
            return Error.Unauthorized("Passkey.Unauthenticated", "Se requiere iniciar sesión.");
        }

        if (string.IsNullOrWhiteSpace(request.DeviceName))
        {
            return Error.Validation("Passkey.InvalidDeviceName", "El nombre del dispositivo es obligatorio.");
        }

        var passkey = await passkeyRepository.GetByIdForUserAsync(passkeyId, currentUserService.UserId.Value, cancellationToken);
        if (passkey is null)
        {
            return Error.NotFound("Passkey.NotFound", "No se encontró la llave de acceso.");
        }

        passkey.Rename(request.DeviceName);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapSummary(passkey);
    }

    public async Task<Result> DeletePasskeyAsync(Guid passkeyId, CancellationToken cancellationToken = default)
    {
        if (!currentUserService.IsAuthenticated || currentUserService.UserId is null)
        {
            return Result.Failure(Error.Unauthorized("Passkey.Unauthenticated", "Se requiere iniciar sesión."));
        }

        var passkey = await passkeyRepository.GetByIdForUserAsync(passkeyId, currentUserService.UserId.Value, cancellationToken);
        if (passkey is null)
        {
            return Result.Failure(Error.NotFound("Passkey.NotFound", "No se encontró la llave de acceso."));
        }

        passkeyRepository.Remove(passkey);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result<PasskeyChallengeResponse>> BeginLoginAsync(
        PasskeyLoginOptionsRequest? request,
        CancellationToken cancellationToken = default)
    {
        IReadOnlyCollection<UserPasskey> allowedPasskeys = [];

        if (!string.IsNullOrWhiteSpace(request?.Email))
        {
            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            var user = await userRepository.GetByEmailWithRolesAsync(normalizedEmail, cancellationToken);
            if (user is not null && user.IsActive)
            {
                allowedPasskeys = await passkeyRepository.ListByUserIdAsync(user.Id, cancellationToken);
            }
        }

        var optionsJson = webAuthnProvider.CreateAssertionOptionsJson(allowedPasskeys);
        var challengeId = GenerateChallengeId();
        challengeStore.Store(BuildLoginChallengeKey(challengeId), optionsJson, ChallengeTtl);

        using var document = JsonDocument.Parse(optionsJson);
        return new PasskeyChallengeResponse(challengeId, document.RootElement.Clone());
    }

    public async Task<Result<AuthResponse>> CompleteLoginAsync(
        PasskeyLoginVerifyRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.ChallengeId))
        {
            return Error.Validation("Passkey.InvalidChallenge", "El identificador del desafío es obligatorio.");
        }

        if (!challengeStore.TryConsume(BuildLoginChallengeKey(request.ChallengeId), out var originalOptionsJson))
        {
            return Error.Unauthorized("Passkey.ChallengeExpired", "El desafío de autenticación expiró o ya fue utilizado.");
        }

        var credentialIdResult = webAuthnProvider.ExtractCredentialId(request.Credential);
        if (credentialIdResult.IsFailure)
        {
            return credentialIdResult.Error;
        }

        var storedPasskey = await passkeyRepository.GetByCredentialIdAsync(credentialIdResult.Value, cancellationToken);
        if (storedPasskey is null)
        {
            return Error.Unauthorized("Passkey.UnknownCredential", "La llave de acceso no está registrada o fue revocada.");
        }

        var user = await userRepository.GetByIdWithRolesAsync(storedPasskey.UserId, cancellationToken);
        if (user is null || !user.IsActive)
        {
            return Error.Unauthorized("Passkey.UserInactive", "La cuenta está inactiva o ya no se encuentra disponible.");
        }

        var verification = await webAuthnProvider.VerifyAssertionAsync(
            originalOptionsJson,
            request.Credential,
            storedPasskey,
            async (credentialId, userHandle, ct) =>
            {
                var owned = await passkeyRepository.ListByUserHandleAsync(userHandle, ct);
                return owned.Any(p => p.CredentialId.AsSpan().SequenceEqual(credentialId));
            },
            cancellationToken);

        if (verification.IsFailure)
        {
            return verification.Error;
        }

        storedPasskey.RecordAuthentication(
            verification.Value.SignCount,
            dateTimeProvider.UtcNow,
            verification.Value.IsBackedUp);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var permissions = await userRepository.GetEffectivePermissionsAsync(user.Id, null, cancellationToken);
        var token = jwtTokenGenerator.GenerateAccessToken(user, permissions);

        return new AuthResponse(token.AccessToken, token.ExpiresAtUtc, AuthService.MapProfile(user, permissions));
    }

    private static string GenerateChallengeId()
    {
        var bytes = RandomNumberGenerator.GetBytes(32);
        return Convert.ToBase64String(bytes)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }

    private static string BuildRegistrationChallengeKey(Guid userId, string challengeId) =>
        $"webauthn:reg:{userId:N}:{challengeId}";

    private static string BuildLoginChallengeKey(string challengeId) =>
        $"webauthn:login:{challengeId}";

    private static PasskeySummaryDto MapSummary(UserPasskey passkey) =>
        new(
            passkey.Id,
            passkey.DeviceName,
            passkey.GetTransportsList(),
            passkey.IsBackedUp,
            passkey.CreatedAtUtc,
            passkey.LastUsedAtUtc);
}
