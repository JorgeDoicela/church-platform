using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Controllers.Communications;

[Route("api/ministries/{ministryId:guid}/communications/tasks")]
public sealed class TasksController(ICoordinationTaskService taskService) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Communications.TasksRead)]
    [ProducesResponseType(typeof(IReadOnlyList<CoordinationTaskDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] Guid? projectId = null,
        CancellationToken cancellationToken = default)
    {
        var result = await taskService.ListAsync(ministryId, projectId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Communications.TasksManage)]
    [ProducesResponseType(typeof(CoordinationTaskDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateCoordinationTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await taskService.CreateAsync(ministryId, request, cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(List), new { ministryId }, result.Value)
            : HandleFailure(result.Error);
    }

    [HttpPatch("{taskId:guid}/status")]
    [HasPermission(Permissions.Communications.TasksManage)]
    [ProducesResponseType(typeof(CoordinationTaskDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStatus(
        Guid ministryId,
        Guid taskId,
        [FromBody] UpdateCoordinationTaskStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await taskService.UpdateStatusAsync(ministryId, taskId, request, cancellationToken);
        return ToActionResult(result);
    }
}
