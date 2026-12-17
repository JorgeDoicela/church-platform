using System.Text.Json;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;

namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record VerifiedPasskeyRegistration(
    byte[] CredentialId,
    byte[] PublicKey,
    byte[] UserHandle,
    uint SignCount,
    Guid AaGuid,
    string CredType,
    IReadOnlyList<string> Transports,
    bool IsBackedUp);

public sealed record VerifiedPasskeyAssertion(
    uint SignCount,
    bool IsBackedUp);

public interface IWebAuthnChallengeStore
{
    void Store(string key, string serializedOptions, TimeSpan ttl);
    bool TryConsume(string key, out string serializedOptions);
}

public interface IWebAuthnProvider
{
    string CreateRegistrationOptionsJson(User user, IReadOnlyCollection<UserPasskey> existingPasskeys);

    Task<Result<VerifiedPasskeyRegistration>> VerifyRegistrationAsync(
        string originalOptionsJson,
        JsonElement attestationResponse,
        Func<byte[], CancellationToken, Task<bool>> isCredentialUniqueAsync,
        CancellationToken cancellationToken = default);

    string CreateAssertionOptionsJson(IReadOnlyCollection<UserPasskey> allowedPasskeys);

    Result<byte[]> ExtractCredentialId(JsonElement assertionResponse);

    Task<Result<VerifiedPasskeyAssertion>> VerifyAssertionAsync(
        string originalOptionsJson,
        JsonElement assertionResponse,
        UserPasskey storedPasskey,
        Func<byte[], byte[], CancellationToken, Task<bool>> isUserHandleOwnerAsync,
        CancellationToken cancellationToken = default);
}
