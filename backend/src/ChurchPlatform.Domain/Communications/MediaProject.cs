using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public sealed class MediaProject : AuditableEntity
{
    private MediaProject() { }

    public Guid MinistryId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public DateTimeOffset? EventDateUtc { get; private set; }
    public bool IsArchived { get; private set; }

    public static MediaProject Create(Guid ministryId, string name, string description, DateTimeOffset? eventDateUtc)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("MediaProject.InvalidMinistry", "Ministry ID is required.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("MediaProject.InvalidName", "Project name is required.");
        }

        return new MediaProject
        {
            MinistryId = ministryId,
            Name = name.Trim(),
            Description = description.Trim(),
            EventDateUtc = eventDateUtc,
            IsArchived = false
        };
    }

    public void UpdateDetails(string name, string description, DateTimeOffset? eventDateUtc)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("MediaProject.InvalidName", "Project name is required.");
        }

        Name = name.Trim();
        Description = description.Trim();
        EventDateUtc = eventDateUtc;
    }

    public void Archive() => IsArchived = true;
}
