using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Broadcasting;

public sealed partial record BroadcastUrl
{
    public LivePlatform Platform { get; }
    public string NormalizedUrl { get; }
    public string? EmbedUrl { get; }
    public string? ExternalVideoId { get; }
    public bool SupportsEmbed { get; }
    public bool SupportsLiveChat { get; }

    private BroadcastUrl(
        LivePlatform platform,
        string normalizedUrl,
        string? embedUrl,
        string? externalVideoId,
        bool supportsEmbed,
        bool supportsLiveChat)
    {
        Platform = platform;
        NormalizedUrl = normalizedUrl;
        EmbedUrl = embedUrl;
        ExternalVideoId = externalVideoId;
        SupportsEmbed = supportsEmbed;
        SupportsLiveChat = supportsLiveChat;
    }

    public static BroadcastUrl Parse(string rawUrl, LivePlatform? expectedPlatform = null)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            throw new DomainException("BroadcastUrl.Empty", "Broadcast URL is required.");
        }

        var trimmed = rawUrl.Trim();
        if (trimmed.Length > 1000)
        {
            throw new DomainException("BroadcastUrl.TooLong", "Broadcast URL exceeds the maximum allowed length.");
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            throw new DomainException("BroadcastUrl.InvalidFormat", "Broadcast URL must be a valid absolute URL.");
        }

        if (uri.Scheme is not ("https" or "http"))
        {
            throw new DomainException("BroadcastUrl.InvalidScheme", "Only HTTP and HTTPS URLs are allowed.");
        }

        var httpsUri = uri.Scheme == "http"
            ? new UriBuilder(uri) { Scheme = Uri.UriSchemeHttps, Port = -1 }.Uri
            : uri;

        var host = httpsUri.Host.ToLowerInvariant();
        var parsed = host switch
        {
            "youtube.com" or "www.youtube.com" or "m.youtube.com" or "youtu.be" or "www.youtu.be" or "youtube-nocookie.com" or "www.youtube-nocookie.com"
                => ParseYouTube(httpsUri, host),
            "facebook.com" or "www.facebook.com" or "m.facebook.com" or "web.facebook.com" or "fb.watch"
                => ParseFacebook(httpsUri),
            "tiktok.com" or "www.tiktok.com" or "m.tiktok.com" or "vm.tiktok.com"
                => ParseTikTok(httpsUri, host),
            "instagram.com" or "www.instagram.com"
                => ParseInstagram(httpsUri),
            "vimeo.com" or "www.vimeo.com" or "player.vimeo.com"
                => ParseVimeo(httpsUri),
            _ => throw new DomainException("BroadcastUrl.UnsupportedHost", $"Host '{host}' is not in the supported broadcast platforms allowlist.")
        };

        if (expectedPlatform.HasValue && parsed.Platform != expectedPlatform.Value)
        {
            throw new DomainException(
                "BroadcastUrl.PlatformMismatch",
                $"The provided URL belongs to '{parsed.Platform}', not '{expectedPlatform.Value}'.");
        }

        return parsed;
    }

    private static BroadcastUrl ParseYouTube(Uri uri, string host)
    {
        string? videoId = null;
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);

        if (host is "youtu.be" or "www.youtu.be")
        {
            videoId = segments.FirstOrDefault();
        }
        else if (segments.Length >= 2 && segments[0] is "live" or "embed" or "shorts")
        {
            videoId = segments[1];
        }
        else if (segments.Length >= 1 && segments[0] == "watch")
        {
            videoId = TryReadQueryParameter(uri.Query, "v");
        }
        else if (segments.Length >= 3 && segments[0] == "channel" && segments[2] == "live")
        {
            var channelId = segments[1];
            if (ChannelIdRegex().IsMatch(channelId))
            {
                var channelEmbed = $"https://www.youtube-nocookie.com/embed/live_stream?channel={channelId}&rel=0&modestbranding=1";
                return new BroadcastUrl(
                    LivePlatform.YouTube,
                    uri.AbsoluteUri,
                    channelEmbed,
                    channelId,
                    supportsEmbed: true,
                    supportsLiveChat: false);
            }
        }
        else if (segments.Length >= 2 && segments[0].StartsWith('@') && segments[1] == "live")
        {
            return new BroadcastUrl(
                LivePlatform.YouTube,
                uri.AbsoluteUri,
                embedUrl: null,
                externalVideoId: segments[0],
                supportsEmbed: false,
                supportsLiveChat: false);
        }

        if (string.IsNullOrWhiteSpace(videoId) || !YouTubeVideoIdRegex().IsMatch(videoId))
        {
            throw new DomainException("BroadcastUrl.InvalidYouTubeVideoId", "Could not extract a valid YouTube video ID from the URL.");
        }

        var canonicalWatch = $"https://www.youtube.com/watch?v={videoId}";
        var embedUrl = $"https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1";

        return new BroadcastUrl(
            LivePlatform.YouTube,
            canonicalWatch,
            embedUrl,
            videoId,
            supportsEmbed: true,
            supportsLiveChat: true);
    }

    private static BroadcastUrl ParseFacebook(Uri uri)
    {
        var normalized = uri.AbsoluteUri;
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);

        if (segments.Length == 0)
        {
            throw new DomainException("BroadcastUrl.InvalidFacebookUrl", "Facebook broadcast URL must point to a video, live stream or page.");
        }

        var videoId = TryReadQueryParameter(uri.Query, "v")
            ?? segments.LastOrDefault(s => NumericIdRegex().IsMatch(s));

        var embedUrl = $"https://www.facebook.com/plugins/video.php?href={Uri.EscapeDataString(normalized)}&show_text=false";

        return new BroadcastUrl(
            LivePlatform.Facebook,
            normalized,
            embedUrl,
            videoId,
            supportsEmbed: true,
            supportsLiveChat: false);
    }

    private static BroadcastUrl ParseTikTok(Uri uri, string host)
    {
        var normalized = uri.AbsoluteUri;
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);

        if (segments.Length == 0)
        {
            throw new DomainException("BroadcastUrl.InvalidTikTokUrl", "TikTok URL must point to a live stream or video.");
        }

        // TikTok VOD: https://www.tiktok.com/@user/video/7123456789012345678
        if (host != "vm.tiktok.com" && segments.Length >= 3 && segments[1] == "video" && NumericIdRegex().IsMatch(segments[2]))
        {
            var videoId = segments[2];
            return new BroadcastUrl(
                LivePlatform.TikTok,
                normalized,
                embedUrl: $"https://www.tiktok.com/embed/v2/{videoId}",
                externalVideoId: videoId,
                supportsEmbed: true,
                supportsLiveChat: false);
        }

        // TikTok LIVE or short link: TikTok blocks live iframes via X-Frame-Options/CSP; handled as native QR + deep-link card.
        var handle = segments.FirstOrDefault(s => s.StartsWith('@'));
        return new BroadcastUrl(
            LivePlatform.TikTok,
            normalized,
            embedUrl: null,
            externalVideoId: handle,
            supportsEmbed: false,
            supportsLiveChat: false);
    }

    private static BroadcastUrl ParseInstagram(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length == 0)
        {
            throw new DomainException("BroadcastUrl.InvalidInstagramUrl", "Instagram URL must point to a profile, live stream or reel.");
        }

        return new BroadcastUrl(
            LivePlatform.Instagram,
            uri.AbsoluteUri,
            embedUrl: null,
            externalVideoId: segments.LastOrDefault(),
            supportsEmbed: false,
            supportsLiveChat: false);
    }

    private static BroadcastUrl ParseVimeo(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var videoId = segments.LastOrDefault(s => NumericIdRegex().IsMatch(s));

        if (string.IsNullOrWhiteSpace(videoId))
        {
            throw new DomainException("BroadcastUrl.InvalidVimeoId", "Could not extract a valid numeric Vimeo video ID from the URL.");
        }

        return new BroadcastUrl(
            LivePlatform.Vimeo,
            $"https://vimeo.com/{videoId}",
            embedUrl: $"https://player.vimeo.com/video/{videoId}",
            externalVideoId: videoId,
            supportsEmbed: true,
            supportsLiveChat: false);
    }

    private static string? TryReadQueryParameter(string query, string key)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            return null;
        }

        var pairs = query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries);
        foreach (var pair in pairs)
        {
            var kv = pair.Split('=', 2);
            if (kv.Length == 2 && string.Equals(kv[0], key, StringComparison.OrdinalIgnoreCase))
            {
                return Uri.UnescapeDataString(kv[1]).Trim();
            }
        }

        return null;
    }

    [GeneratedRegex(@"^[A-Za-z0-9_-]{11}$", RegexOptions.Compiled)]
    private static partial Regex YouTubeVideoIdRegex();

    [GeneratedRegex(@"^UC[A-Za-z0-9_-]{22}$", RegexOptions.Compiled)]
    private static partial Regex ChannelIdRegex();

    [GeneratedRegex(@"^\d{5,25}$", RegexOptions.Compiled)]
    private static partial Regex NumericIdRegex();
}
