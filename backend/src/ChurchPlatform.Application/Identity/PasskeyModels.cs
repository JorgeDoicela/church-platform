using System.Text.Json;

namespace ChurchPlatform.Application.Identity;

public sealed record PasskeyChallengeResponse(
    string ChallengeId,
    JsonElement Options);

public sealed record PasskeyRegisterVerifyRequest(
    string ChallengeId,
    string DeviceName,
    JsonElement Credential);

public sealed record PasskeyLoginOptionsRequest(
    string? Email);

public sealed record PasskeyLoginVerifyRequest(
    string ChallengeId,
    JsonElement Credential);

public sealed record RenamePasskeyRequest(
    string DeviceName);

public sealed record PasskeySummaryDto(
    Guid Id,
    string DeviceName,
    IReadOnlyList<string> Transports,
    bool IsBackedUp,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? LastUsedAtUtc);
