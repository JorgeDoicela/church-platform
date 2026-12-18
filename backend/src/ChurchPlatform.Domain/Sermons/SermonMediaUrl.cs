using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Sermons;

public sealed partial record SermonMediaUrl
{
    public SermonVideoPlatform Platform { get; }
    public string NormalizedUrl { get; }
    public string? EmbedUrl { get; }
    public string? ExternalVideoId { get; }
    public string? SuggestedThumbnailUrl { get; }
    public bool SupportsEmbed { get; }

    private SermonMediaUrl(
        SermonVideoPlatform platform,
        string normalizedUrl,
        string? embedUrl,
        string? externalVideoId,
        string? suggestedThumbnailUrl,
        bool supportsEmbed)
    {
        Platform = platform;
        NormalizedUrl = normalizedUrl;
        EmbedUrl = embedUrl;
        ExternalVideoId = externalVideoId;
        SuggestedThumbnailUrl = suggestedThumbnailUrl;
        SupportsEmbed = supportsEmbed;
    }

    public static SermonMediaUrl Parse(string rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            throw new DomainException("SermonMediaUrl.Empty", "La URL del video es obligatoria.");
        }

        var trimmed = rawUrl.Trim();
        if (trimmed.Length > 1000)
        {
            throw new DomainException("SermonMediaUrl.TooLong", "La URL del video excede los 1000 caracteres permitidos.");
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) || uri.Scheme is not ("https" or "http"))
        {
            throw new DomainException("SermonMediaUrl.InvalidFormat", "La URL del video debe ser una dirección HTTP o HTTPS válida.");
        }

        var httpsUri = uri.Scheme == "http"
            ? new UriBuilder(uri) { Scheme = Uri.UriSchemeHttps, Port = -1 }.Uri
            : uri;

        var host = httpsUri.Host.ToLowerInvariant();

        return host switch
        {
            "youtube.com" or "www.youtube.com" or "m.youtube.com" or "youtu.be" or "www.youtu.be" or "youtube-nocookie.com" or "www.youtube-nocookie.com"
                => ParseYouTube(httpsUri, host),
            "vimeo.com" or "www.vimeo.com" or "player.vimeo.com"
                => ParseVimeo(httpsUri),
            "facebook.com" or "www.facebook.com" or "m.facebook.com" or "web.facebook.com" or "fb.watch"
                => ParseFacebook(httpsUri),
            _ => new SermonMediaUrl(
                SermonVideoPlatform.Other,
                httpsUri.AbsoluteUri,
                embedUrl: null,
                externalVideoId: null,
                suggestedThumbnailUrl: null,
                supportsEmbed: false)
        };
    }

    private static SermonMediaUrl ParseYouTube(Uri uri, string host)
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

        if (string.IsNullOrWhiteSpace(videoId) || !YouTubeVideoIdRegex().IsMatch(videoId))
        {
            throw new DomainException(
                "SermonMediaUrl.InvalidYouTubeVideoId",
                "No se pudo extraer un identificador válido de video de YouTube desde la URL proporcionada.");
        }

        return new SermonMediaUrl(
            SermonVideoPlatform.YouTube,
            $"https://www.youtube.com/watch?v={videoId}",
            $"https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1",
            videoId,
            $"https://i.ytimg.com/vi/{videoId}/hqdefault.jpg",
            supportsEmbed: true);
    }

    private static SermonMediaUrl ParseVimeo(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var videoId = segments.LastOrDefault(s => NumericIdRegex().IsMatch(s));

        if (string.IsNullOrWhiteSpace(videoId))
        {
            throw new DomainException(
                "SermonMediaUrl.InvalidVimeoId",
                "No se pudo extraer un identificador numérico válido de Vimeo desde la URL proporcionada.");
        }

        return new SermonMediaUrl(
            SermonVideoPlatform.Vimeo,
            $"https://vimeo.com/{videoId}",
            $"https://player.vimeo.com/video/{videoId}",
            videoId,
            suggestedThumbnailUrl: null,
            supportsEmbed: true);
    }

    private static SermonMediaUrl ParseFacebook(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length == 0)
        {
            throw new DomainException(
                "SermonMediaUrl.InvalidFacebookUrl",
                "La URL de Facebook debe apuntar a un video válido.");
        }

        var normalized = uri.AbsoluteUri;
        var videoId = TryReadQueryParameter(uri.Query, "v")
            ?? segments.LastOrDefault(s => NumericIdRegex().IsMatch(s));

        return new SermonMediaUrl(
            SermonVideoPlatform.Facebook,
            normalized,
            $"https://www.facebook.com/plugins/video.php?href={Uri.EscapeDataString(normalized)}&show_text=false",
            videoId,
            suggestedThumbnailUrl: null,
            supportsEmbed: true);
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

    [GeneratedRegex(@"^\d{5,25}$", RegexOptions.Compiled)]
    private static partial Regex NumericIdRegex();
}
