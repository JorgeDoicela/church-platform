using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Broadcasting;

public sealed class PlatformMetadataProvider(
    IHttpClientFactory httpClientFactory,
    ILogger<PlatformMetadataProvider> logger) : ILivePlatformMetadataProvider
{
    public async Task<ResolvedPlatformMetadata> ResolveAsync(
        string rawUrl,
        LivePlatform? expectedPlatform = null,
        CancellationToken cancellationToken = default)
    {
        var parsed = BroadcastUrl.Parse(rawUrl, expectedPlatform);

        string? suggestedTitle = null;
        string? suggestedAuthor = null;
        string? suggestedThumbnailUrl = parsed.Platform == LivePlatform.YouTube && !string.IsNullOrWhiteSpace(parsed.ExternalVideoId) && parsed.ExternalVideoId.Length == 11
            ? $"https://i.ytimg.com/vi/{parsed.ExternalVideoId}/hqdefault.jpg"
            : null;

        var oEmbedEndpoint = parsed.Platform switch
        {
            LivePlatform.YouTube => $"https://www.youtube.com/oembed?url={Uri.EscapeDataString(parsed.NormalizedUrl)}&format=json",
            LivePlatform.Vimeo => $"https://vimeo.com/api/oembed.json?url={Uri.EscapeDataString(parsed.NormalizedUrl)}",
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
                logger.LogWarning(ex, "oEmbed metadata lookup failed for platform {Platform} URL {Url}. Falling back to parsed metadata.", parsed.Platform, parsed.NormalizedUrl);
            }
        }

        return new ResolvedPlatformMetadata(
            parsed.Platform,
            parsed.NormalizedUrl,
            parsed.EmbedUrl,
            parsed.ExternalVideoId,
            parsed.SupportsEmbed,
            parsed.SupportsLiveChat,
            suggestedTitle,
            suggestedAuthor,
            suggestedThumbnailUrl);
    }
}
