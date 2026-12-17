namespace ChurchPlatform.Domain.Broadcasting;

public enum BroadcastStatus
{
    Draft = 0,
    Scheduled = 1,
    Live = 2,
    Ended = 3,
    Archived = 4
}

public enum LivePlatform
{
    YouTube = 0,
    Facebook = 1,
    TikTok = 2,
    Instagram = 3,
    Vimeo = 4
}

public enum MetricPlatform
{
    YouTube = 0,
    Facebook = 1,
    TikTok = 2,
    Instagram = 3,
    Vimeo = 4,
    Web = 5,
    ManualTotal = 6
}

public enum EngagementEventType
{
    PageView = 0,
    Play = 1,
    Heartbeat = 2,
    PlatformSwitch = 3,
    ExternalClick = 4,
    Share = 5,
    CalendarAdd = 6,
    CtaClick = 7
}

public enum MetricSource
{
    ApiPoll = 0,
    WebTelemetry = 1,
    ManualEntry = 2
}

public enum PrayerRequestStatus
{
    Pending = 0,
    Reviewed = 1,
    Prayed = 2,
    Archived = 3
}
