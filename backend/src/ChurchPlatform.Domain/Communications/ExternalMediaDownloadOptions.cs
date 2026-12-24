using System.Net;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public enum ExternalMediaPlatform
{
    YouTube = 1,
    Facebook = 2,
    Direct = 3
}

public enum ExternalDownloadMode
{
    VideoMp4 = 1,
    AudioMp3 = 2,
    AudioM4a = 3
}

public enum VideoQualityPreset
{
    Best = 1,
    P1080 = 2,
    P720 = 3,
    P480 = 4
}

public sealed record ExternalMediaDownloadOptions
{
    private static readonly string[] YouTubeHosts =
    [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
        "youtu.be",
        "www.youtu.be"
    ];

    private static readonly string[] FacebookHosts =
    [
        "facebook.com",
        "www.facebook.com",
        "m.facebook.com",
        "web.facebook.com",
        "fb.watch",
        "www.fb.watch"
    ];

    public ExternalMediaPlatform Platform { get; }
    public ExternalDownloadMode Mode { get; }
    public VideoQualityPreset Quality { get; }

    private ExternalMediaDownloadOptions(
        ExternalMediaPlatform platform,
        ExternalDownloadMode mode,
        VideoQualityPreset quality)
    {
        Platform = platform;
        Mode = mode;
        Quality = quality;
    }

    public static ExternalMediaDownloadOptions Create(
        Uri sourceUrl,
        ExternalDownloadMode mode = ExternalDownloadMode.VideoMp4,
        VideoQualityPreset quality = VideoQualityPreset.P1080,
        bool requireSupportedSocialPlatform = false)
    {
        ValidateSafeExternalUri(sourceUrl);

        var platform = DetectPlatform(sourceUrl);
        if (requireSupportedSocialPlatform && platform == ExternalMediaPlatform.Direct)
        {
            throw new DomainException(
                "MediaJob.UnsupportedPlatform",
                "Solo se admiten enlaces de YouTube o Facebook.");
        }

        if (!Enum.IsDefined(mode))
        {
            throw new DomainException("MediaJob.InvalidDownloadMode", "El formato de descarga seleccionado no es válido.");
        }

        if (!Enum.IsDefined(quality))
        {
            throw new DomainException("MediaJob.InvalidQuality", "La calidad de video seleccionada no es válida.");
        }

        return new ExternalMediaDownloadOptions(platform, mode, quality);
    }

    public static ExternalMediaPlatform DetectPlatform(Uri sourceUrl)
    {
        var host = sourceUrl.Host.Trim().ToLowerInvariant();
        if (YouTubeHosts.Contains(host, StringComparer.Ordinal))
        {
            return ExternalMediaPlatform.YouTube;
        }

        if (FacebookHosts.Contains(host, StringComparer.Ordinal))
        {
            return ExternalMediaPlatform.Facebook;
        }

        return ExternalMediaPlatform.Direct;
    }

    public static void ValidateSafeExternalUri(Uri sourceUrl)
    {
        if (sourceUrl is null || !sourceUrl.IsAbsoluteUri)
        {
            throw new DomainException("MediaJob.InvalidSourceUrl", "La URL de origen debe ser una dirección absoluta válida.");
        }

        if (sourceUrl.Scheme is not ("http" or "https"))
        {
            throw new DomainException("MediaJob.InvalidSourceUrl", "Solo se admiten URLs con protocolo HTTP o HTTPS.");
        }

        var host = sourceUrl.Host.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(host)
            || host is "localhost" or "127.0.0.1" or "::1" or "0.0.0.0"
            || host.EndsWith(".local", StringComparison.Ordinal)
            || host.EndsWith(".internal", StringComparison.Ordinal))
        {
            throw new DomainException("MediaJob.BlockedHost", "No se permiten direcciones locales o internas como origen.");
        }

        if (IPAddress.TryParse(host, out var ip) && IsPrivateOrLoopback(ip))
        {
            throw new DomainException("MediaJob.BlockedHost", "No se permiten direcciones IP privadas o reservadas.");
        }
    }

    public string GetTargetExtension() => Mode switch
    {
        ExternalDownloadMode.VideoMp4 => ".mp4",
        ExternalDownloadMode.AudioMp3 => ".mp3",
        ExternalDownloadMode.AudioM4a => ".m4a",
        _ => ".mp4"
    };

    private static bool IsPrivateOrLoopback(IPAddress ip)
    {
        if (IPAddress.IsLoopback(ip))
        {
            return true;
        }

        if (ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal || ip.IsIPv6Multicast)
        {
            return true;
        }

        var bytes = ip.GetAddressBytes();
        if (bytes.Length != 4)
        {
            return false;
        }

        return bytes[0] == 10
            || (bytes[0] == 172 && bytes[1] is >= 16 and <= 31)
            || (bytes[0] == 192 && bytes[1] == 168)
            || (bytes[0] == 169 && bytes[1] == 254)
            || bytes[0] == 127
            || bytes[0] == 0;
    }
}
