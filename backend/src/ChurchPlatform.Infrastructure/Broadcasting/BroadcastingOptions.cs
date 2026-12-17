using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Broadcasting;

public sealed class YouTubeApiOptions
{
    public const string SectionName = "YouTubeApi";
    public string ApiKey { get; init; } = string.Empty;
    public int PollingIntervalSeconds { get; init; } = 180;
}

public sealed class BroadcastingAnalyticsOptions
{
    public const string SectionName = "BroadcastingAnalytics";
    public string DailySalt { get; init; } = string.Empty;
}

public sealed class ConfiguredAnalyticsSaltProvider(IOptions<BroadcastingAnalyticsOptions> options) : IAnalyticsSaltProvider
{
    private readonly string _fallbackSalt = Guid.NewGuid().ToString("N");

    public string GetSalt()
    {
        var configured = options.Value.DailySalt;
        return string.IsNullOrWhiteSpace(configured) || configured.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase)
            ? _fallbackSalt
            : configured;
    }
}
