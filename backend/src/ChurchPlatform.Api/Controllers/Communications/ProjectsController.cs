using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Controllers.Communications;

[Route("api/ministries/{ministryId:guid}/communications/projects")]
public sealed class ProjectsController(IMediaProjectService projectService) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Communications.ProjectsRead)]
    [ProducesResponseType(typeof(IReadOnlyList<MediaProjectDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] bool includeArchived = false,
        CancellationToken cancellationToken = default)
    {
        var result = await projectService.ListAsync(ministryId, includeArchived, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Communications.ProjectsManage)]
    [ProducesResponseType(typeof(MediaProjectDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateMediaProjectRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await projectService.CreateAsync(ministryId, request, cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(List), new { ministryId }, result.Value)
            : HandleFailure(result.Error);
    }

    [HttpPost("{projectId:guid}/archive")]
    [HasPermission(Permissions.Communications.ProjectsManage)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Archive(
        Guid ministryId,
        Guid projectId,
        CancellationToken cancellationToken = default)
    {
        var result = await projectService.ArchiveAsync(ministryId, projectId, cancellationToken);
        return ToActionResult(result);
    }
}
