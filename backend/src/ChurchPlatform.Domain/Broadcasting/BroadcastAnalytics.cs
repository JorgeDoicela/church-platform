using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Broadcasting;

public sealed class BroadcastMetricSnapshot : BaseEntity
{
    private BroadcastMetricSnapshot() { }

    public Guid BroadcastId { get; private set; }
    public LiveBroadcast Broadcast { get; private set; } = null!;
    public MetricPlatform Platform { get; private set; }
    public MetricSource Source { get; private set; }
    public DateTimeOffset CapturedAtUtc { get; private set; }
    public int ConcurrentViewers { get; private set; }
    public int TotalViews { get; private set; }
    public int LikesCount { get; private set; }
    public int CommentsCount { get; private set; }
    public int SharesCount { get; private set; }

    public static BroadcastMetricSnapshot Create(
        Guid broadcastId,
        MetricPlatform platform,
        MetricSource source,
        DateTimeOffset capturedAtUtc,
        int concurrentViewers,
        int totalViews,
        int likesCount = 0,
        int commentsCount = 0,
        int sharesCount = 0)
    {
        if (broadcastId == Guid.Empty)
        {
            throw new DomainException("BroadcastMetricSnapshot.InvalidBroadcast", "El identificador de la transmisión es obligatorio.");
        }

        return new BroadcastMetricSnapshot
        {
            BroadcastId = broadcastId,
            Platform = platform,
            Source = source,
            CapturedAtUtc = capturedAtUtc,
            ConcurrentViewers = Math.Max(0, concurrentViewers),
            TotalViews = Math.Max(0, totalViews),
            LikesCount = Math.Max(0, likesCount),
            CommentsCount = Math.Max(0, commentsCount),
            SharesCount = Math.Max(0, sharesCount)
        };
    }
}

public sealed class BroadcastEngagementEvent : BaseEntity
{
    private BroadcastEngagementEvent() { }

    public Guid BroadcastId { get; private set; }
    public LiveBroadcast Broadcast { get; private set; } = null!;
    public EngagementEventType EventType { get; private set; }
    public LivePlatform? Platform { get; private set; }
    public string SessionHash { get; private set; } = string.Empty;
    public string DeviceType { get; private set; } = "Desktop";
    public string? UtmSource { get; private set; }
    public string? UtmCampaign { get; private set; }
    public string? ReferrerHost { get; private set; }
    public string MetadataJson { get; private set; } = "{}";
    public DateTimeOffset OccurredAtUtc { get; private set; }

    public static BroadcastEngagementEvent Create(
        Guid broadcastId,
        EngagementEventType eventType,
        LivePlatform? platform,
        string sessionHash,
        string deviceType,
        string? utmSource,
        string? utmCampaign,
        string? referrerHost,
        string? metadataJson,
        DateTimeOffset occurredAtUtc)
    {
        if (broadcastId == Guid.Empty)
        {
            throw new DomainException("BroadcastEngagementEvent.InvalidBroadcast", "El identificador de la transmisión es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(sessionHash))
        {
            throw new DomainException("BroadcastEngagementEvent.InvalidSessionHash", "El hash de sesión es obligatorio.");
        }

        return new BroadcastEngagementEvent
        {
            BroadcastId = broadcastId,
            EventType = eventType,
            Platform = platform,
            SessionHash = sessionHash.Trim()[..Math.Min(sessionHash.Trim().Length, 64)],
            DeviceType = NormalizeDevice(deviceType),
            UtmSource = SanitizeTag(utmSource, 80),
            UtmCampaign = SanitizeTag(utmCampaign, 120),
            ReferrerHost = SanitizeTag(referrerHost, 160),
            MetadataJson = string.IsNullOrWhiteSpace(metadataJson) ? "{}" : metadataJson.Trim(),
            OccurredAtUtc = occurredAtUtc
        };
    }

    private static string NormalizeDevice(string? device) => device?.Trim() switch
    {
        "Mobile" => "Mobile",
        "Tablet" => "Tablet",
        _ => "Desktop"
    };

    private static string? SanitizeTag(string? value, int maxLen)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        return trimmed.Length > maxLen ? trimmed[..maxLen] : trimmed;
    }
}
