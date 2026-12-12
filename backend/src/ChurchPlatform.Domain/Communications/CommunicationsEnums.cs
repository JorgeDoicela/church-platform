namespace ChurchPlatform.Domain.Communications;

public enum MediaAssetType
{
    Video = 0,
    Audio = 1,
    Image = 2,
    Document = 3
}

public enum MediaAssetStatus
{
    PendingUpload = 0,
    Ready = 1,
    Archived = 2,
    Failed = 3
}

public enum MediaJobType
{
    VideoCut = 0,
    AudioAlign = 1,
    ExternalDownload = 2,
    ProxyGeneration = 3,
    AudioNormalize = 4
}

public enum MediaJobStatus
{
    Queued = 0,
    Processing = 1,
    Completed = 2,
    Failed = 3,
    Cancelled = 4
}

public enum CoordinationTaskStatus
{
    Backlog = 0,
    InProgress = 1,
    InReview = 2,
    Done = 3
}

public enum TaskPriority
{
    Low = 0,
    Medium = 1,
    High = 2,
    Urgent = 3
}
