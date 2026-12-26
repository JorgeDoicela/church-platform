using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class CommunicationsDomainTests
{
    [Fact]
    public void CoordinationTask_Create_InitializesInBacklog()
    {
        var task = CoordinationTask.Create(
            Guid.NewGuid(),
            null,
            "Coordinate Sunday broadcast checklist",
            "Verify cameras, slides and live stream links",
            TaskPriority.High,
            assignedUserId: null,
            dueDateUtc: DateTimeOffset.UtcNow.AddDays(2));

        Assert.Equal(CoordinationTaskStatus.Backlog, task.Status);
        task.ChangeStatus(CoordinationTaskStatus.InProgress);
        Assert.Equal(CoordinationTaskStatus.InProgress, task.Status);
    }

    [Fact]
    public void MediaProject_Create_InitializesUnarchived()
    {
        var ministryId = Guid.NewGuid();
        var project = MediaProject.Create(
            ministryId,
            "Campaña Semana Santa",
            "Planificación de transmisiones y anuncios",
            DateTimeOffset.UtcNow.AddDays(14));

        Assert.Equal(ministryId, project.MinistryId);
        Assert.False(project.IsArchived);
        project.Archive();
        Assert.True(project.IsArchived);
    }
}
