using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class UserPasskeyTests
{
    [Fact]
    public void Create_WithValidData_NormalizesFields()
    {
        var userId = Guid.NewGuid();
        var passkey = UserPasskey.Create(
            userId,
            [1, 2, 3, 4],
            [5, 6, 7, 8],
            userId.ToByteArray(),
            signCount: 0,
            Guid.NewGuid(),
            "public-key",
            "  Windows Hello · Laptop  ",
            ["Internal", "hybrid", "INTERNAL"],
            isBackedUp: true);

        Assert.Equal(userId, passkey.UserId);
        Assert.Equal("Windows Hello · Laptop", passkey.DeviceName);
        Assert.Equal("internal,hybrid", passkey.Transports);
        Assert.Equal(["internal", "hybrid"], passkey.GetTransportsList());
        Assert.True(passkey.IsBackedUp);
        Assert.Null(passkey.LastUsedAtUtc);
    }

    [Fact]
    public void Create_WithEmptyCredentialId_ThrowsDomainException()
    {
        var userId = Guid.NewGuid();
        Assert.Throws<DomainException>(() => UserPasskey.Create(
            userId,
            [],
            [1, 2],
            userId.ToByteArray(),
            0,
            Guid.Empty,
            "public-key",
            "Laptop",
            null,
            false));
    }

    [Fact]
    public void Create_WithTooLongDeviceName_ThrowsDomainException()
    {
        var userId = Guid.NewGuid();
        var longName = new string('a', UserPasskey.MaxDeviceNameLength + 1);

        Assert.Throws<DomainException>(() => UserPasskey.Create(
            userId,
            [1, 2],
            [3, 4],
            userId.ToByteArray(),
            0,
            Guid.Empty,
            "public-key",
            longName,
            null,
            false));
    }

    [Fact]
    public void RecordAuthentication_WithAdvancingSignCount_UpdatesCounterAndTimestamp()
    {
        var userId = Guid.NewGuid();
        var passkey = UserPasskey.Create(
            userId,
            [1, 2],
            [3, 4],
            userId.ToByteArray(),
            signCount: 2,
            Guid.Empty,
            "public-key",
            "YubiKey",
            ["usb"],
            isBackedUp: false);

        var now = DateTimeOffset.UtcNow;
        passkey.RecordAuthentication(3, now, isBackedUp: false);

        Assert.Equal(3u, passkey.SignCount);
        Assert.Equal(now, passkey.LastUsedAtUtc);
    }

    [Fact]
    public void RecordAuthentication_WithZeroSignCountAuthenticator_SucceedsPerW3CSpec()
    {
        var userId = Guid.NewGuid();
        var passkey = UserPasskey.Create(
            userId,
            [1, 2],
            [3, 4],
            userId.ToByteArray(),
            signCount: 0,
            Guid.Empty,
            "public-key",
            "Windows Hello",
            ["internal"],
            isBackedUp: true);

        var now = DateTimeOffset.UtcNow;
        passkey.RecordAuthentication(0, now, isBackedUp: true);

        Assert.Equal(0u, passkey.SignCount);
        Assert.Equal(now, passkey.LastUsedAtUtc);
    }

    [Theory]
    [InlineData(5u, 5u)]
    [InlineData(5u, 4u)]
    [InlineData(5u, 0u)]
    public void RecordAuthentication_WithNonAdvancingSignCount_ThrowsCloneDetectionException(
        uint initialCount,
        uint reportedCount)
    {
        var userId = Guid.NewGuid();
        var passkey = UserPasskey.Create(
            userId,
            [1, 2],
            [3, 4],
            userId.ToByteArray(),
            signCount: initialCount,
            Guid.Empty,
            "public-key",
            "Security Key",
            ["usb"],
            isBackedUp: false);

        var ex = Assert.Throws<DomainException>(() =>
            passkey.RecordAuthentication(reportedCount, DateTimeOffset.UtcNow, isBackedUp: false));

        Assert.Equal("Passkey.SignCountRegression", ex.Code);
    }

    [Fact]
    public void Rename_WithValidName_UpdatesDeviceName()
    {
        var userId = Guid.NewGuid();
        var passkey = UserPasskey.Create(
            userId,
            [1, 2],
            [3, 4],
            userId.ToByteArray(),
            0,
            Guid.Empty,
            "public-key",
            "Old Name",
            null,
            false);

        passkey.Rename("  MacBook Pro Touch ID  ");

        Assert.Equal("MacBook Pro Touch ID", passkey.DeviceName);
    }
}
