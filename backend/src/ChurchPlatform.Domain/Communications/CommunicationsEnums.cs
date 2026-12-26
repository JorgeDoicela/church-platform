namespace ChurchPlatform.Domain.Communications;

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
