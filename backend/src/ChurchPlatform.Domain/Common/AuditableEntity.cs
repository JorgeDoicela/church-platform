namespace ChurchPlatform.Domain.Common;

public abstract class AuditableEntity : BaseEntity
{
    public DateTimeOffset CreatedAtUtc { get; private set; }
    public Guid? CreatedBy { get; private set; }
    public DateTimeOffset? UpdatedAtUtc { get; private set; }
    public Guid? UpdatedBy { get; private set; }

    public void SetCreatedAudit(DateTimeOffset timestampUtc, Guid? userId)
    {
        CreatedAtUtc = timestampUtc;
        CreatedBy = userId;
    }

    public void SetUpdatedAudit(DateTimeOffset timestampUtc, Guid? userId)
    {
        UpdatedAtUtc = timestampUtc;
        UpdatedBy = userId;
    }
}
