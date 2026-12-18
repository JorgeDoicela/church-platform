using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Sermons;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Sermons;

public sealed class SermonVideoMetadataProvider(
    IHttpClientFactory httpClientFactory,
    ILogger<SermonVideoMetadataProvider> logger) : ISermonVideoMetadataProvider
{
    public async Task<ResolvedSermonVideoMetadata> ResolveAsync(
        string rawUrl,
        CancellationToken cancellationToken = default)
    {
        var parsed = SermonMediaUrl.Parse(rawUrl);

        string? suggestedTitle = null;
        string? suggestedAuthor = null;
        var suggestedThumbnailUrl = parsed.SuggestedThumbnailUrl;

        var oEmbedEndpoint = parsed.Platform switch
        {
            SermonVideoPlatform.YouTube => $"https://www.youtube.com/oembed?url={Uri.EscapeDataString(parsed.NormalizedUrl)}&format=json",
            SermonVideoPlatform.Vimeo => $"https://vimeo.com/api/oembed.json?url={Uri.EscapeDataString(parsed.NormalizedUrl)}",
            _ => null
        };

        if (oEmbedEndpoint is not null)
        {
            try
            {
                var client = httpClientFactory.CreateClient("BroadcastOEmbed");
                using var response = await client.GetAsync(oEmbedEndpoint, cancellationToken);
                if (response.IsSuccessStatusCode)
                {
                    await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
                    using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
                    var root = doc.RootElement;

                    if (root.TryGetProperty("title", out var titleProp) && titleProp.ValueKind == JsonValueKind.String)
                    {
                        suggestedTitle = titleProp.GetString()?.Trim();
                    }

                    if (root.TryGetProperty("author_name", out var authorProp) && authorProp.ValueKind == JsonValueKind.String)
                    {
                        suggestedAuthor = authorProp.GetString()?.Trim();
                    }

                    if (root.TryGetProperty("thumbnail_url", out var thumbProp) && thumbProp.ValueKind == JsonValueKind.String)
                    {
                        var thumb = thumbProp.GetString()?.Trim();
                        if (!string.IsNullOrWhiteSpace(thumb))
                        {
                            suggestedThumbnailUrl = thumb;
                        }
                    }
                }
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
            {
                logger.LogWarning(
                    ex,
                    "oEmbed metadata lookup failed for sermon video platform {Platform} URL {Url}. Falling back to parsed metadata.",
                    parsed.Platform,
                    parsed.NormalizedUrl);
            }
        }

        return new ResolvedSermonVideoMetadata(
            parsed.Platform,
            parsed.NormalizedUrl,
            parsed.EmbedUrl,
            parsed.ExternalVideoId,
            suggestedTitle,
            suggestedAuthor,
            suggestedThumbnailUrl,
            parsed.SupportsEmbed);
    }
}
