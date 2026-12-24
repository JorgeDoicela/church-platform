using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;
using Xunit;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class PasswordResetDomainTests
{
    private static readonly string ValidHash = new('a', PasswordResetToken.TokenHashLength);

    [Fact]
    public void Create_ShouldNormalizeHashAndBeValidBeforeExpiration()
    {
        var now = new DateTimeOffset(2026, 12, 24, 18, 0, 0, TimeSpan.Zero);
        var expires = now.AddMinutes(30);

        var token = PasswordResetToken.Create(Guid.NewGuid(), ValidHash.ToUpperInvariant(), expires, now, " 127.0.0.1 ");

        Assert.Equal(ValidHash, token.TokenHash);
        Assert.Equal("127.0.0.1", token.RequestedFromIp);
        Assert.True(token.IsValidAt(now.AddMinutes(10)));
        Assert.False(token.IsValidAt(expires));
    }

    [Fact]
    public void Create_ShouldThrowWhenHashLengthIsInvalid()
    {
        var now = DateTimeOffset.UtcNow;

        Assert.Throws<DomainException>(() =>
            PasswordResetToken.Create(Guid.NewGuid(), "short-hash", now.AddMinutes(30), now));
    }

    [Fact]
    public void MarkAsUsed_ShouldInvalidateTokenAndRejectReuse()
    {
        var now = new DateTimeOffset(2026, 12, 24, 18, 0, 0, TimeSpan.Zero);
        var token = PasswordResetToken.Create(Guid.NewGuid(), ValidHash, now.AddMinutes(30), now);

        token.MarkAsUsed(now.AddMinutes(5));

        Assert.False(token.IsValidAt(now.AddMinutes(6)));
        Assert.Throws<DomainException>(() => token.MarkAsUsed(now.AddMinutes(6)));
    }

    [Fact]
    public void MarkAsUsed_ShouldThrowWhenRevokedOrExpired()
    {
        var now = new DateTimeOffset(2026, 12, 24, 18, 0, 0, TimeSpan.Zero);
        var revoked = PasswordResetToken.Create(Guid.NewGuid(), ValidHash, now.AddMinutes(30), now);
        revoked.Revoke(now.AddMinutes(1));

        Assert.False(revoked.IsValidAt(now.AddMinutes(2)));
        Assert.Throws<DomainException>(() => revoked.MarkAsUsed(now.AddMinutes(2)));

        var expired = PasswordResetToken.Create(Guid.NewGuid(), ValidHash, now.AddMinutes(10), now);
        Assert.Throws<DomainException>(() => expired.MarkAsUsed(now.AddMinutes(15)));
    }

    [Fact]
    public void UserUpdatePasswordHash_ShouldUpdateAndValidateNonEmpty()
    {
        var user = User.Create("servidor@ibss.org", "Servidor IBSS", "old-hash");

        user.UpdatePasswordHash("new-secure-hash");

        Assert.Equal("new-secure-hash", user.PasswordHash);
        Assert.Throws<DomainException>(() => user.UpdatePasswordHash("   "));
    }

    [Fact]
    public void UserCreate_ShouldDeriveOrNormalizeUsername()
    {
        var derived = User.Create("Lider.Audio@ibss.org", "Líder Audio", "hash-1");
        Assert.Equal("lider.audio", derived.Username);

        var explicitUser = User.Create("otro@ibss.org", "Otro Servidor", "hash-2", username: " Jorge_IBSS ");
        Assert.Equal("jorge_ibss", explicitUser.Username);

        Assert.Throws<DomainException>(() =>
            User.Create("otro@ibss.org", "Otro", "hash-3", username: "invalido@correo.com"));
    }
}
