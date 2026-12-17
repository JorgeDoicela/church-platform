using System.Globalization;
using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Broadcasting;

public sealed class YouTubeMetricsClient(
    IHttpClientFactory httpClientFactory,
    IOptions<YouTubeApiOptions> options,
    ILogger<YouTubeMetricsClient> logger) : IYouTubeMetricsClient
{
    private readonly YouTubeApiOptions _options = options.Value;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_options.ApiKey) &&
        !_options.ApiKey.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase);

    public async Task<YouTubeVideoMetrics?> FetchVideoMetricsAsync(string videoId, CancellationToken cancellationToken = default)
    {
        if (!IsConfigured || string.IsNullOrWhiteSpace(videoId) || videoId.Length != 11)
        {
            return null;
        }

        var endpoint = $"https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,statistics&id={Uri.EscapeDataString(videoId)}&key={Uri.EscapeDataString(_options.ApiKey)}";

        try
        {
            var client = httpClientFactory.CreateClient("YouTubeDataApi");
            using var response = await client.GetAsync(endpoint, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning(
                    "YouTube Data API v3 returned status {StatusCode} while polling video {VideoId}.",
                    (int)response.StatusCode,
                    videoId);
                return null;
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            if (!doc.RootElement.TryGetProperty("items", out var items) ||
                items.ValueKind != JsonValueKind.Array ||
                items.GetArrayLength() == 0)
            {
                return null;
            }

            var item = items[0];
            var concurrent = 0;
            var totalViews = 0;
            var likes = 0;
            var comments = 0;

            if (item.TryGetProperty("liveStreamingDetails", out var liveDetails) &&
                liveDetails.TryGetProperty("concurrentViewers", out var concurrentProp))
            {
                concurrent = ParseJsonInt(concurrentProp);
            }

            if (item.TryGetProperty("statistics", out var stats))
            {
                if (stats.TryGetProperty("viewCount", out var viewProp)) totalViews = ParseJsonInt(viewProp);
                if (stats.TryGetProperty("likeCount", out var likeProp)) likes = ParseJsonInt(likeProp);
                if (stats.TryGetProperty("commentCount", out var commentProp)) comments = ParseJsonInt(commentProp);
            }

            return new YouTubeVideoMetrics(concurrent, totalViews, likes, comments);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            logger.LogWarning(ex, "YouTube Data API v3 polling failed for video {VideoId}.", videoId);
            return null;
        }
    }

    private static int ParseJsonInt(JsonElement element)
    {
        if (element.ValueKind == JsonValueKind.Number && element.TryGetInt32(out var num))
        {
            return Math.Max(0, num);
        }

        if (element.ValueKind == JsonValueKind.String &&
            int.TryParse(element.GetString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var parsed))
        {
            return Math.Max(0, parsed);
        }

        return 0;
    }
}
