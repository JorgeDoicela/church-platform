using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;
using Xunit;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class ExternalMediaDownloadTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ", ExternalMediaPlatform.YouTube)]
    [InlineData("https://youtu.be/dQw4w9WgXcQ", ExternalMediaPlatform.YouTube)]
    [InlineData("https://m.youtube.com/shorts/abc123", ExternalMediaPlatform.YouTube)]
    [InlineData("https://www.facebook.com/watch/?v=123456789", ExternalMediaPlatform.Facebook)]
    [InlineData("https://fb.watch/abcXYZ123/", ExternalMediaPlatform.Facebook)]
    [InlineData("https://m.facebook.com/reel/987654321", ExternalMediaPlatform.Facebook)]
    [InlineData("https://cdn.example.org/video.mp4", ExternalMediaPlatform.Direct)]
    public void Create_ShouldDetectExpectedPlatform(string url, ExternalMediaPlatform expected)
    {
        var options = ExternalMediaDownloadOptions.Create(new Uri(url));
        Assert.Equal(expected, options.Platform);
    }

    [Theory]
    [InlineData("http://localhost:5000/video.mp4")]
    [InlineData("http://127.0.0.1/video.mp4")]
    [InlineData("http://169.254.169.254/latest/meta-data")]
    [InlineData("http://192.168.1.10/video.mp4")]
    [InlineData("http://10.0.0.5/video.mp4")]
    [InlineData("ftp://example.com/video.mp4")]
    public void Create_ShouldBlockSsrfAndNonHttpSchemes(string url)
    {
        Assert.Throws<DomainException>(() => ExternalMediaDownloadOptions.Create(new Uri(url)));
    }

    [Fact]
    public void Create_ShouldRejectDirectPlatformWhenSocialPlatformRequired()
    {
        var directUrl = new Uri("https://cdn.example.org/video.mp4");
        Assert.Throws<DomainException>(() =>
            ExternalMediaDownloadOptions.Create(directUrl, requireSupportedSocialPlatform: true));
    }

    [Fact]
    public void CreateExternalDownload_ShouldSerializePlatformModeAndQuality()
    {
        var url = new Uri("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
        var options = ExternalMediaDownloadOptions.Create(url, ExternalDownloadMode.AudioMp3, VideoQualityPreset.P720);

        var job = MediaJob.CreateExternalDownload(Guid.NewGuid(), null, url, "predica.mp3", options, "Prédica Dominical");

        Assert.Equal(MediaJobType.ExternalDownload, job.JobType);
        Assert.Contains("\"platform\":\"YouTube\"", job.ParametersJson);
        Assert.Contains("\"mode\":\"AudioMp3\"", job.ParametersJson);
        Assert.Contains("\"quality\":\"P720\"", job.ParametersJson);
    }
}
