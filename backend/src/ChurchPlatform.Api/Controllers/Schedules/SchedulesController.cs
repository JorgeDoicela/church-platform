using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Schedules.DTOs;
using ChurchPlatform.Application.Schedules.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Schedules;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Schedules;

[Route("api/ministries/{ministryId:guid}/schedules")]
public sealed class SchedulesController(
    IServiceScheduleService scheduleService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Schedules.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<ServiceScheduleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] bool? isActive = null,
        [FromQuery] ScheduleModality? modality = null,
        [FromQuery] DayOfWeek? dayOfWeek = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.ListByMinistryAsync(
            ministryId,
            isActive,
            modality,
            dayOfWeek,
            search,
            cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{scheduleId:guid}")]
    [HasPermission(Permissions.Schedules.CatalogRead)]
    [ProducesResponseType(typeof(ServiceScheduleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.GetByIdAsync(ministryId, scheduleId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Schedules.CatalogManage)]
    [ProducesResponseType(typeof(ServiceScheduleDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateServiceScheduleRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSchedules, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { ministryId, scheduleId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{scheduleId:guid}")]
    [HasPermission(Permissions.Schedules.CatalogManage)]
    [ProducesResponseType(typeof(ServiceScheduleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid scheduleId,
        [FromBody] UpdateServiceScheduleRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.UpdateAsync(ministryId, scheduleId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSchedules, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{scheduleId:guid}/activate")]
    [HasPermission(Permissions.Schedules.CatalogManage)]
    [ProducesResponseType(typeof(ServiceScheduleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Activate(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.SetActiveAsync(ministryId, scheduleId, true, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSchedules, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{scheduleId:guid}/deactivate")]
    [HasPermission(Permissions.Schedules.CatalogManage)]
    [ProducesResponseType(typeof(ServiceScheduleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Deactivate(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.SetActiveAsync(ministryId, scheduleId, false, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSchedules, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPut("reorder")]
    [HasPermission(Permissions.Schedules.CatalogManage)]
    [ProducesResponseType(typeof(IReadOnlyList<ServiceScheduleDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Reorder(
        Guid ministryId,
        [FromBody] ReorderServiceSchedulesRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.ReorderAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSchedules, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("{scheduleId:guid}")]
    [HasPermission(Permissions.Schedules.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid scheduleId,
        CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.DeleteAsync(ministryId, scheduleId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSchedules, cancellationToken);
        }

        return ToActionResult(result);
    }
}
