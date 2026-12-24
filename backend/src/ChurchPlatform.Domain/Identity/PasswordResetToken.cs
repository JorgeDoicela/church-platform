using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Identity;

public sealed class PasswordResetToken : AuditableEntity
{
    public const int TokenHashLength = 64;
    public const int MaxIpLength = 64;

    private PasswordResetToken() { }

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public string TokenHash { get; private set; } = string.Empty;
    public DateTimeOffset ExpiresAtUtc { get; private set; }
    public DateTimeOffset? UsedAtUtc { get; private set; }
    public DateTimeOffset? RevokedAtUtc { get; private set; }
    public string? RequestedFromIp { get; private set; }

    public static PasswordResetToken Create(
        Guid userId,
        string tokenHash,
        DateTimeOffset expiresAtUtc,
        DateTimeOffset nowUtc,
        string? requestedFromIp = null)
    {
        if (userId == Guid.Empty)
        {
            throw new DomainException("PasswordResetToken.InvalidUser", "El usuario asociado al token es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(tokenHash) || tokenHash.Length != TokenHashLength)
        {
            throw new DomainException("PasswordResetToken.InvalidHash", "El hash del token de recuperación no es válido.");
        }

        if (expiresAtUtc <= nowUtc)
        {
            throw new DomainException("PasswordResetToken.InvalidExpiration", "La expiración del token debe ser posterior a la fecha actual.");
        }

        var normalizedIp = string.IsNullOrWhiteSpace(requestedFromIp)
            ? null
            : requestedFromIp.Trim();

        if (normalizedIp is not null && normalizedIp.Length > MaxIpLength)
        {
            normalizedIp = normalizedIp[..MaxIpLength];
        }

        return new PasswordResetToken
        {
            UserId = userId,
            TokenHash = tokenHash.Trim().ToLowerInvariant(),
            ExpiresAtUtc = expiresAtUtc,
            RequestedFromIp = normalizedIp
        };
    }

    public bool IsValidAt(DateTimeOffset nowUtc)
    {
        return UsedAtUtc is null && RevokedAtUtc is null && nowUtc < ExpiresAtUtc;
    }

    public void MarkAsUsed(DateTimeOffset usedAtUtc)
    {
        if (UsedAtUtc is not null)
        {
            throw new DomainException("PasswordResetToken.AlreadyUsed", "El token de recuperación ya fue utilizado.");
        }

        if (RevokedAtUtc is not null)
        {
            throw new DomainException("PasswordResetToken.Revoked", "El token de recuperación fue revocado.");
        }

        if (usedAtUtc >= ExpiresAtUtc)
        {
            throw new DomainException("PasswordResetToken.Expired", "El token de recuperación ha expirado.");
        }

        UsedAtUtc = usedAtUtc;
    }

    public void Revoke(DateTimeOffset revokedAtUtc)
    {
        if (UsedAtUtc is not null || RevokedAtUtc is not null)
        {
            return;
        }

        RevokedAtUtc = revokedAtUtc;
    }
}
