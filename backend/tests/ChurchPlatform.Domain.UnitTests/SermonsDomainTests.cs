using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Sermons;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class SermonsDomainTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ?si=abc123", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/live/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    public void SermonMediaUrl_ShouldParseYouTubeVariantsAndSuggestThumbnail(string rawUrl, string expectedId)
    {
        var parsed = SermonMediaUrl.Parse(rawUrl);

        Assert.Equal(SermonVideoPlatform.YouTube, parsed.Platform);
        Assert.Equal(expectedId, parsed.ExternalVideoId);
        Assert.Equal($"https://www.youtube-nocookie.com/embed/{expectedId}?rel=0&modestbranding=1", parsed.EmbedUrl);
        Assert.Equal($"https://i.ytimg.com/vi/{expectedId}/hqdefault.jpg", parsed.SuggestedThumbnailUrl);
        Assert.True(parsed.SupportsEmbed);
    }

    [Fact]
    public void SermonMediaUrl_ShouldParseVimeoUrl()
    {
        var parsed = SermonMediaUrl.Parse("https://vimeo.com/987654321");

        Assert.Equal(SermonVideoPlatform.Vimeo, parsed.Platform);
        Assert.Equal("987654321", parsed.ExternalVideoId);
        Assert.Equal("https://player.vimeo.com/video/987654321", parsed.EmbedUrl);
        Assert.True(parsed.SupportsEmbed);
    }

    [Fact]
    public void SermonMediaUrl_ShouldParseFacebookVideoUrl()
    {
        var parsed = SermonMediaUrl.Parse("https://www.facebook.com/iglesia/videos/1234567890123/");

        Assert.Equal(SermonVideoPlatform.Facebook, parsed.Platform);
        Assert.Equal("1234567890123", parsed.ExternalVideoId);
        Assert.StartsWith("https://www.facebook.com/plugins/video.php?href=", parsed.EmbedUrl);
        Assert.True(parsed.SupportsEmbed);
    }

    [Fact]
    public void SermonMediaUrl_ShouldHandleOtherHttpsUrlWithoutEmbed()
    {
        var parsed = SermonMediaUrl.Parse("https://media.iglesia.org/sermon-01.mp4");

        Assert.Equal(SermonVideoPlatform.Other, parsed.Platform);
        Assert.Null(parsed.EmbedUrl);
        Assert.False(parsed.SupportsEmbed);
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-url")]
    [InlineData("javascript:alert(1)")]
    [InlineData("https://www.youtube.com/watch?v=invalid")]
    public void SermonMediaUrl_ShouldRejectInvalidUrls(string rawUrl)
    {
        Assert.Throws<DomainException>(() => SermonMediaUrl.Parse(rawUrl));
    }

    [Fact]
    public void Sermon_Create_ShouldNormalizeSlugAndInferYouTubeThumbnail()
    {
        var ministryId = Guid.NewGuid();
        var sermon = Sermon.Create(
            ministryId,
            "La luz que disipa nuestras tinieblas",
            "Exposición sobre 1 Juan 1.",
            "Pastor Juan Pérez",
            null,
            new DateOnly(2026, 12, 7),
            "1 Juan 1:5-10",
            "1 Juan",
            "https://youtu.be/dQw4w9WgXcQ",
            null,
            null,
            null,
            "Dios es luz.",
            "# Introducción\nTexto",
            "[\"gracia\",\"luz\"]",
            2700);

        Assert.Equal("la-luz-que-disipa-nuestras-tinieblas", sermon.Slug);
        Assert.Equal("Pastor", sermon.SpeakerRole);
        Assert.Equal(SermonStatus.Draft, sermon.Status);
        Assert.Equal(SermonVideoPlatform.YouTube, sermon.VideoPlatform);
        Assert.Equal("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg", sermon.ThumbnailUrl);
        Assert.False(sermon.IsFeatured);
    }

    [Fact]
    public void Sermon_Lifecycle_ShouldEnforceFeaturedOnlyWhenPublished()
    {
        var sermon = Sermon.Create(
            Guid.NewGuid(),
            "Cristo nuestro sumo sacerdote",
            null,
            "Equipo Pastoral",
            "Pastor",
            new DateOnly(2026, 11, 22),
            "Hebreos 7:1-19",
            "Hebreos",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null);

        Assert.Throws<DomainException>(() => sermon.SetFeatured(true));

        var publishedAt = DateTimeOffset.UtcNow;
        sermon.Publish(publishedAt);
        Assert.Equal(SermonStatus.Published, sermon.Status);
        Assert.Equal(publishedAt, sermon.PublishedAtUtc);

        sermon.SetFeatured(true);
        Assert.True(sermon.IsFeatured);

        sermon.Unpublish();
        Assert.Equal(SermonStatus.Draft, sermon.Status);
        Assert.False(sermon.IsFeatured);

        sermon.Publish(publishedAt.AddHours(1));
        sermon.SetFeatured(true);
        sermon.Archive();
        Assert.Equal(SermonStatus.Archived, sermon.Status);
        Assert.False(sermon.IsFeatured);
    }

    [Fact]
    public void SermonSeries_CreateAndUpdate_ShouldGenerateAsciiSlug()
    {
        var series = SermonSeries.Create(
            Guid.NewGuid(),
            "Carta a los Hebreos: Supremacía de Cristo",
            "Estudio expositivo completo.",
            "Hebreos 1-13",
            "/images/landing/sermon-1.webp",
            1);

        Assert.Equal("carta-a-los-hebreos-supremacia-de-cristo", series.Slug);
        Assert.Equal(SermonSeriesStatus.Active, series.Status);

        series.Update("Hebreos", "Actualizada", "Hebreos 1-13", null, SermonSeriesStatus.Completed, 2);
        Assert.Equal(SermonSeriesStatus.Completed, series.Status);
        Assert.Equal(2, series.DisplayOrder);
    }
}
