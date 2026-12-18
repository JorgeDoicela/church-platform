using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public sealed class CoordinationTask : AuditableEntity
{
    private CoordinationTask() { }

    public Guid MinistryId { get; private set; }
    public Guid? MediaProjectId { get; private set; }
    public MediaProject? MediaProject { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public CoordinationTaskStatus Status { get; private set; }
    public TaskPriority Priority { get; private set; }
    public Guid? AssignedUserId { get; private set; }
    public DateTimeOffset? DueDateUtc { get; private set; }

    public static CoordinationTask Create(
        Guid ministryId,
        Guid? mediaProjectId,
        string title,
        string description,
        TaskPriority priority,
        Guid? assignedUserId,
        DateTimeOffset? dueDateUtc)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("CoordinationTask.InvalidMinistry", "El identificador del ministerio es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(title))
        {
            throw new DomainException("CoordinationTask.InvalidTitle", "El título de la tarea es obligatorio.");
        }

        return new CoordinationTask
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            Title = title.Trim(),
            Description = description.Trim(),
            Status = CoordinationTaskStatus.Backlog,
            Priority = priority,
            AssignedUserId = assignedUserId,
            DueDateUtc = dueDateUtc
        };
    }

    public void ChangeStatus(CoordinationTaskStatus newStatus)
    {
        Status = newStatus;
    }

    public void AssignTo(Guid? userId)
    {
        AssignedUserId = userId;
    }

    public void UpdateDetails(string title, string description, TaskPriority priority, DateTimeOffset? dueDateUtc)
    {
        if (string.IsNullOrWhiteSpace(title))
        {
            throw new DomainException("CoordinationTask.InvalidTitle", "El título de la tarea es obligatorio.");
        }

        Title = title.Trim();
        Description = description.Trim();
        Priority = priority;
        DueDateUtc = dueDateUtc;
    }
}
