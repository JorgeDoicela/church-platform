using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Identity;

public sealed class UserPasskey : AuditableEntity
{
    public const int MaxDeviceNameLength = 120;

    private UserPasskey() { }

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public byte[] CredentialId { get; private set; } = [];
    public byte[] PublicKey { get; private set; } = [];
    public byte[] UserHandle { get; private set; } = [];
    public uint SignCount { get; private set; }
    public Guid AaGuid { get; private set; }
    public string CredType { get; private set; } = "public-key";
    public string DeviceName { get; private set; } = string.Empty;
    public string Transports { get; private set; } = string.Empty;
    public bool IsBackedUp { get; private set; }
    public DateTimeOffset? LastUsedAtUtc { get; private set; }

    public static UserPasskey Create(
        Guid userId,
        byte[] credentialId,
        byte[] publicKey,
        byte[] userHandle,
        uint signCount,
        Guid aaGuid,
        string credType,
        string deviceName,
        IEnumerable<string>? transports,
        bool isBackedUp)
    {
        if (userId == Guid.Empty)
        {
            throw new DomainException("Passkey.InvalidUser", "El identificador de usuario es obligatorio.");
        }

        if (credentialId is null || credentialId.Length == 0)
        {
            throw new DomainException("Passkey.InvalidCredentialId", "El identificador de credencial es obligatorio.");
        }

        if (publicKey is null || publicKey.Length == 0)
        {
            throw new DomainException("Passkey.InvalidPublicKey", "La clave pública de la credencial es obligatoria.");
        }

        if (userHandle is null || userHandle.Length == 0)
        {
            throw new DomainException("Passkey.InvalidUserHandle", "El identificador de usuario WebAuthn es obligatorio.");
        }

        var normalizedName = NormalizeDeviceName(deviceName);
        var normalizedCredType = string.IsNullOrWhiteSpace(credType) ? "public-key" : credType.Trim();
        var normalizedTransports = transports is null
            ? string.Empty
            : string.Join(',', transports
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .Select(t => t.Trim().ToLowerInvariant())
                .Distinct(StringComparer.Ordinal));

        return new UserPasskey
        {
            UserId = userId,
            CredentialId = [.. credentialId],
            PublicKey = [.. publicKey],
            UserHandle = [.. userHandle],
            SignCount = signCount,
            AaGuid = aaGuid,
            CredType = normalizedCredType,
            DeviceName = normalizedName,
            Transports = normalizedTransports,
            IsBackedUp = isBackedUp
        };
    }

    public void RecordAuthentication(uint newSignCount, DateTimeOffset authenticatedAtUtc, bool isBackedUp)
    {
        // W3C WebAuthn §7.2: if either counter is non-zero and newSignCount <= stored SignCount,
        // the authenticator may have been cloned.
        if ((newSignCount > 0 || SignCount > 0) && newSignCount <= SignCount)
        {
            throw new DomainException(
                "Passkey.SignCountRegression",
                "El contador de firma del autenticador no avanzó. Posible credencial clonada.");
        }

        SignCount = newSignCount;
        IsBackedUp = isBackedUp;
        LastUsedAtUtc = authenticatedAtUtc;
    }

    public void Rename(string deviceName)
    {
        DeviceName = NormalizeDeviceName(deviceName);
    }

    public IReadOnlyList<string> GetTransportsList()
    {
        if (string.IsNullOrWhiteSpace(Transports))
        {
            return [];
        }

        return Transports.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    private static string NormalizeDeviceName(string deviceName)
    {
        var trimmed = string.IsNullOrWhiteSpace(deviceName) ? "Llave de acceso" : deviceName.Trim();
        if (trimmed.Length > MaxDeviceNameLength)
        {
            throw new DomainException(
                "Passkey.DeviceNameTooLong",
                $"El nombre del dispositivo no puede superar los {MaxDeviceNameLength} caracteres.");
        }

        return trimmed;
    }
}
