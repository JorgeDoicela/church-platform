using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.Services;

public interface ICoordinationTaskService
{
    Task<Result<IReadOnlyList<CoordinationTaskDto>>> ListAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default);
    Task<Result<CoordinationTaskDto>> CreateAsync(Guid ministryId, CreateCoordinationTaskRequest request, CancellationToken cancellationToken = default);
    Task<Result<CoordinationTaskDto>> UpdateStatusAsync(Guid ministryId, Guid taskId, UpdateCoordinationTaskStatusRequest request, CancellationToken cancellationToken = default);
}

public sealed class CoordinationTaskService(
    ICoordinationTaskRepository taskRepository,
    IUnitOfWork unitOfWork) : ICoordinationTaskService
{
    public async Task<Result<IReadOnlyList<CoordinationTaskDto>>> ListAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default)
    {
        var tasks = await taskRepository.ListByMinistryAsync(ministryId, projectId, cancellationToken);
        var dtos = tasks.Select(MapToDto).ToArray();
        return Result.Success<IReadOnlyList<CoordinationTaskDto>>(dtos);
    }

    public async Task<Result<CoordinationTaskDto>> CreateAsync(Guid ministryId, CreateCoordinationTaskRequest request, CancellationToken cancellationToken = default)
    {
        var task = CoordinationTask.Create(
            ministryId,
            request.MediaProjectId,
            request.Title,
            request.Description,
            request.Priority,
            request.AssignedUserId,
            request.DueDateUtc);

        await taskRepository.AddAsync(task, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(task);
    }

    public async Task<Result<CoordinationTaskDto>> UpdateStatusAsync(
        Guid ministryId,
        Guid taskId,
        UpdateCoordinationTaskStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await taskRepository.GetByIdAsync(taskId, cancellationToken);
        if (task is null || task.MinistryId != ministryId)
        {
            return Error.NotFound("Communications.Task.NotFound", "No se encontró la tarea de coordinación.");
        }

        task.ChangeStatus(request.Status);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(task);
    }

    private static CoordinationTaskDto MapToDto(CoordinationTask task) => new(
        task.Id,
        task.MinistryId,
        task.MediaProjectId,
        task.Title,
        task.Description,
        task.Status.ToString(),
        task.Priority.ToString(),
        task.AssignedUserId,
        task.DueDateUtc,
        task.CreatedAtUtc);
}
