using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class BroadcastingDomainTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ?si=abc123", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/live/dQw4w9WgXcQ?feature=share", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    public void BroadcastUrl_ShouldParseYouTubeVariantsIntoNoCookieEmbed(string rawUrl, string expectedId)
    {
        var parsed = BroadcastUrl.Parse(rawUrl);

        Assert.Equal(LivePlatform.YouTube, parsed.Platform);
        Assert.Equal(expectedId, parsed.ExternalVideoId);
        Assert.Equal($"https://www.youtube-nocookie.com/embed/{expectedId}?rel=0&modestbranding=1", parsed.EmbedUrl);
        Assert.True(parsed.SupportsEmbed);
        Assert.True(parsed.SupportsLiveChat);
    }

    [Fact]
    public void BroadcastUrl_ShouldParseFacebookLiveIntoPluginEmbed()
    {
        var parsed = BroadcastUrl.Parse("https://www.facebook.com/iglesia/videos/1234567890123/");

        Assert.Equal(LivePlatform.Facebook, parsed.Platform);
        Assert.Equal("1234567890123", parsed.ExternalVideoId);
        Assert.True(parsed.SupportsEmbed);
        Assert.False(parsed.SupportsLiveChat);
        Assert.StartsWith("https://www.facebook.com/plugins/video.php?href=", parsed.EmbedUrl);
    }

    [Fact]
    public void BroadcastUrl_ShouldMarkTikTokLiveAsNonEmbeddable()
    {
        var parsed = BroadcastUrl.Parse("https://www.tiktok.com/@ibssquito/live");

        Assert.Equal(LivePlatform.TikTok, parsed.Platform);
        Assert.Equal("@ibssquito", parsed.ExternalVideoId);
        Assert.False(parsed.SupportsEmbed);
        Assert.Null(parsed.EmbedUrl);
    }

    [Fact]
    public void BroadcastUrl_ShouldParseTikTokVodAsEmbeddable()
    {
        var parsed = BroadcastUrl.Parse("https://www.tiktok.com/@ibssquito/video/7345678901234567890");

        Assert.Equal(LivePlatform.TikTok, parsed.Platform);
        Assert.Equal("7345678901234567890", parsed.ExternalVideoId);
        Assert.True(parsed.SupportsEmbed);
        Assert.Equal("https://www.tiktok.com/embed/v2/7345678901234567890", parsed.EmbedUrl);
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("https://evil.example.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://localhost:5000/live")]
    [InlineData("not-a-url")]
    public void BroadcastUrl_ShouldRejectUnsupportedOrUnsafeUrls(string rawUrl)
    {
        Assert.Throws<DomainException>(() => BroadcastUrl.Parse(rawUrl));
    }

    [Fact]
    public void BroadcastUrl_ShouldRejectPlatformMismatch()
    {
        var ex = Assert.Throws<DomainException>(() =>
            BroadcastUrl.Parse("https://youtu.be/dQw4w9WgXcQ", LivePlatform.Facebook));

        Assert.Equal("BroadcastUrl.PlatformMismatch", ex.Code);
    }

    [Fact]
    public void LiveBroadcast_ShouldRequirePlatformLinksBeforeGoingLive()
    {
        var broadcast = LiveBroadcast.Create(
            Guid.NewGuid(),
            "Culto Dominical — La Soberanía de Dios",
            "Descripción",
            "Pastor",
            "Romanos",
            "Romanos 8:28",
            null,
            DateTimeOffset.UtcNow.AddHours(1));

        Assert.Equal(BroadcastStatus.Scheduled, broadcast.Status);
        Assert.Equal("culto-dominical-la-soberania-de-dios", broadcast.Slug);

        var ex = Assert.Throws<DomainException>(() => broadcast.GoLive(DateTimeOffset.UtcNow));
        Assert.Equal("LiveBroadcast.MissingPlatformLinks", ex.Code);
    }

    [Fact]
    public void LiveBroadcast_ShouldTransitionThroughFullLifecycleAndMaintainSinglePrimary()
    {
        var broadcast = LiveBroadcast.Create(
            Guid.NewGuid(),
            "Culto de Adoración",
            null,
            "Equipo Pastoral",
            "Salmos",
            "Salmo 23",
            null,
            null);

        Assert.Equal(BroadcastStatus.Draft, broadcast.Status);

        var yt = BroadcastUrl.Parse("https://youtu.be/dQw4w9WgXcQ");
        var tt = BroadcastUrl.Parse("https://www.tiktok.com/@ibssquito/live");

        broadcast.UpsertPlatformLink(yt, isPrimary: true, chatEnabled: true, displayOrder: 0);
        broadcast.UpsertPlatformLink(tt, isPrimary: false, chatEnabled: false, displayOrder: 1);

        Assert.Single(broadcast.PlatformLinks, l => l.IsPrimary);

        var now = DateTimeOffset.UtcNow;
        broadcast.GoLive(now);
        Assert.Equal(BroadcastStatus.Live, broadcast.Status);
        Assert.Equal(now, broadcast.ActualStartUtc);

        broadcast.End(now.AddHours(1));
        Assert.Equal(BroadcastStatus.Ended, broadcast.Status);
        Assert.Equal(now.AddHours(1), broadcast.EndedAtUtc);

        broadcast.Archive();
        Assert.Equal(BroadcastStatus.Archived, broadcast.Status);
    }

    [Fact]
    public void BroadcastMetricSnapshot_ShouldClampNegativeValuesToZero()
    {
        var snapshot = BroadcastMetricSnapshot.Create(
            Guid.NewGuid(),
            MetricPlatform.YouTube,
            MetricSource.ApiPoll,
            DateTimeOffset.UtcNow,
            concurrentViewers: -5,
            totalViews: 240,
            likesCount: -1,
            commentsCount: 12,
            sharesCount: 4);

        Assert.Equal(0, snapshot.ConcurrentViewers);
        Assert.Equal(240, snapshot.TotalViews);
        Assert.Equal(0, snapshot.LikesCount);
        Assert.Equal(12, snapshot.CommentsCount);
        Assert.Equal(4, snapshot.SharesCount);
    }

    [Fact]
    public void BroadcastEngagementEvent_ShouldNormalizeDeviceAndRequireSessionHash()
    {
        var ev = BroadcastEngagementEvent.Create(
            Guid.NewGuid(),
            EngagementEventType.Heartbeat,
            LivePlatform.YouTube,
            "abc123sessionhash",
            "UnknownDevice",
            "whatsapp",
            "domingo",
            "wa.me",
            null,
            DateTimeOffset.UtcNow);

        Assert.Equal("Desktop", ev.DeviceType);
        Assert.Equal("{}", ev.MetadataJson);

        Assert.Throws<DomainException>(() => BroadcastEngagementEvent.Create(
            Guid.NewGuid(),
            EngagementEventType.PageView,
            null,
            "   ",
            "Mobile",
            null,
            null,
            null,
            null,
            DateTimeOffset.UtcNow));
    }

    [Fact]
    public void BroadcastPrayerRequest_ShouldSupportAnonymousAndStatusUpdate()
    {
        var prayer = BroadcastPrayerRequest.Create(
            Guid.NewGuid(),
            "Juan Pérez",
            isAnonymous: true,
            "Oren por mi familia esta semana.",
            null);

        Assert.True(prayer.IsAnonymous);
        Assert.Null(prayer.RequesterName);
        Assert.Equal(PrayerRequestStatus.Pending, prayer.Status);

        var reviewerId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;
        prayer.UpdateStatus(PrayerRequestStatus.Prayed, reviewerId, now);

        Assert.Equal(PrayerRequestStatus.Prayed, prayer.Status);
        Assert.Equal(reviewerId, prayer.ReviewedByUserId);
        Assert.Equal(now, prayer.ReviewedAtUtc);
    }
}
