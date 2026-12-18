using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;
using Fido2NetLib;
using Fido2NetLib.Objects;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Auth;

public sealed class WebAuthnOptions
{
    public const string SectionName = "WebAuthn";

    public string RpId { get; set; } = "localhost";
    public string RpName { get; set; } = "Iglesia Bautista Soberano Señor";
    public string[] Origins { get; set; } = ["http://localhost:4200"];
    public int TimestampDriftTolerance { get; set; } = 300_000;
}

public sealed class InMemoryWebAuthnChallengeStore(IMemoryCache memoryCache) : IWebAuthnChallengeStore
{
    private readonly Lock _consumeLock = new();

    public void Store(string key, string serializedOptions, TimeSpan ttl)
    {
        memoryCache.Set(key, serializedOptions, new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = ttl
        });
    }

    public bool TryConsume(string key, out string serializedOptions)
    {
        lock (_consumeLock)
        {
            if (memoryCache.TryGetValue(key, out string? value) && !string.IsNullOrEmpty(value))
            {
                memoryCache.Remove(key);
                serializedOptions = value;
                return true;
            }
        }

        serializedOptions = string.Empty;
        return false;
    }
}

public sealed class Fido2WebAuthnProvider(
    IFido2 fido2,
    ILogger<Fido2WebAuthnProvider> logger) : IWebAuthnProvider
{
    public string CreateRegistrationOptionsJson(User user, IReadOnlyCollection<UserPasskey> existingPasskeys)
    {
        var fidoUser = new Fido2User
        {
            Id = user.Id.ToByteArray(),
            Name = user.Email,
            DisplayName = user.FullName
        };

        var excludeCredentials = existingPasskeys
            .Select(p => new PublicKeyCredentialDescriptor(p.CredentialId))
            .ToList();

        var authenticatorSelection = new AuthenticatorSelection
        {
            ResidentKey = ResidentKeyRequirement.Required,
            UserVerification = UserVerificationRequirement.Required
        };

        var options = fido2.RequestNewCredential(new RequestNewCredentialParams
        {
            User = fidoUser,
            ExcludeCredentials = excludeCredentials,
            AuthenticatorSelection = authenticatorSelection,
            AttestationPreference = AttestationConveyancePreference.None
        });

        return options.ToJson();
    }

    public async Task<Result<VerifiedPasskeyRegistration>> VerifyRegistrationAsync(
        string originalOptionsJson,
        JsonElement attestationResponse,
        Func<byte[], CancellationToken, Task<bool>> isCredentialUniqueAsync,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var originalOptions = CredentialCreateOptions.FromJson(originalOptionsJson);
            var response = attestationResponse.Deserialize<AuthenticatorAttestationRawResponse>();
            if (response is null)
            {
                return Error.Validation("Passkey.InvalidPayload", "Los datos de registro WebAuthn no son válidos.");
            }

            var credential = await fido2.MakeNewCredentialAsync(new MakeNewCredentialParams
            {
                AttestationResponse = response,
                OriginalOptions = originalOptions,
                IsCredentialIdUniqueToUserCallback = (args, ct) => isCredentialUniqueAsync(args.CredentialId, ct)
            }, cancellationToken);

            var transports = credential.Transports is null
                ? Array.Empty<string>()
                : credential.Transports.Select(t => t.ToString().ToLowerInvariant()).ToArray();

            return new VerifiedPasskeyRegistration(
                credential.Id,
                credential.PublicKey,
                credential.User.Id,
                credential.SignCount,
                credential.AaGuid,
                credential.Type.ToString().ToLowerInvariant(),
                transports,
                credential.IsBackedUp);
        }
        catch (Fido2VerificationException ex)
        {
            logger.LogWarning(ex, "WebAuthn registration verification failed.");
            return Error.Validation("Passkey.VerificationFailed", $"No se pudo verificar la llave de acceso: {ex.Message}");
        }
        catch (JsonException ex)
        {
            logger.LogWarning(ex, "WebAuthn registration JSON deserialization failed.");
            return Error.Validation("Passkey.InvalidPayload", "El formato de registro WebAuthn es inválido.");
        }
    }

    public string CreateAssertionOptionsJson(IReadOnlyCollection<UserPasskey> allowedPasskeys)
    {
        var allowedCredentials = allowedPasskeys
            .Select(p => new PublicKeyCredentialDescriptor(p.CredentialId))
            .ToList();

        var options = fido2.GetAssertionOptions(new GetAssertionOptionsParams
        {
            AllowedCredentials = allowedCredentials,
            UserVerification = UserVerificationRequirement.Required
        });

        return options.ToJson();
    }

    public Result<byte[]> ExtractCredentialId(JsonElement assertionResponse)
    {
        try
        {
            if (assertionResponse.ValueKind != JsonValueKind.Object)
            {
                return Error.Validation("Passkey.InvalidPayload", "Los datos de autenticación WebAuthn no son válidos.");
            }

            string? rawIdText = null;
            if (assertionResponse.TryGetProperty("rawId", out var rawIdProp) && rawIdProp.ValueKind == JsonValueKind.String)
            {
                rawIdText = rawIdProp.GetString();
            }
            else if (assertionResponse.TryGetProperty("id", out var idProp) && idProp.ValueKind == JsonValueKind.String)
            {
                rawIdText = idProp.GetString();
            }

            if (string.IsNullOrWhiteSpace(rawIdText))
            {
                return Error.Validation("Passkey.MissingCredentialId", "Falta el identificador de la credencial.");
            }

            return Base64UrlDecode(rawIdText);
        }
        catch (FormatException)
        {
            return Error.Validation("Passkey.InvalidCredentialId", "La codificación del identificador de credencial no es válida.");
        }
    }

    public async Task<Result<VerifiedPasskeyAssertion>> VerifyAssertionAsync(
        string originalOptionsJson,
        JsonElement assertionResponse,
        UserPasskey storedPasskey,
        Func<byte[], byte[], CancellationToken, Task<bool>> isUserHandleOwnerAsync,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var originalOptions = AssertionOptions.FromJson(originalOptionsJson);
            var response = assertionResponse.Deserialize<AuthenticatorAssertionRawResponse>();
            if (response is null)
            {
                return Error.Validation("Passkey.InvalidPayload", "Los datos de autenticación WebAuthn no son válidos.");
            }

            var result = await fido2.MakeAssertionAsync(new MakeAssertionParams
            {
                AssertionResponse = response,
                OriginalOptions = originalOptions,
                StoredPublicKey = storedPasskey.PublicKey,
                StoredSignatureCounter = storedPasskey.SignCount,
                IsUserHandleOwnerOfCredentialIdCallback = (args, ct) =>
                    isUserHandleOwnerAsync(args.CredentialId, args.UserHandle, ct)
            }, cancellationToken);

            return new VerifiedPasskeyAssertion(result.SignCount, result.IsBackedUp);
        }
        catch (Fido2VerificationException ex)
        {
            logger.LogWarning(ex, "WebAuthn assertion verification failed for passkey {PasskeyId}.", storedPasskey.Id);
            return Error.Unauthorized("Passkey.AuthenticationFailed", "No se pudo verificar la autenticación biométrica.");
        }
        catch (JsonException ex)
        {
            logger.LogWarning(ex, "WebAuthn assertion JSON deserialization failed.");
            return Error.Validation("Passkey.InvalidPayload", "El formato de autenticación WebAuthn es inválido.");
        }
    }

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2:
                padded += "==";
                break;
            case 3:
                padded += "=";
                break;
        }

        return Convert.FromBase64String(padded);
    }
}
