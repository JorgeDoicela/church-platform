using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Broadcasting.Services;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Broadcasting;

[Route("api/ministries/{ministryId:guid}/broadcasts")]
public sealed class BroadcastsController(
    ILiveBroadcastService broadcastService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Broadcasting.LivesRead)]
    [ProducesResponseType(typeof(IReadOnlyList<LiveBroadcastDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] BroadcastStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.ListByMinistryAsync(ministryId, status, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{broadcastId:guid}")]
    [HasPermission(Permissions.Broadcasting.LivesRead)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.GetByIdAsync(ministryId, broadcastId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateBroadcastRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { ministryId, broadcastId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{broadcastId:guid}")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid broadcastId,
        [FromBody] UpdateBroadcastRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.UpdateAsync(ministryId, broadcastId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("resolve-url")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(ResolveBroadcastUrlResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> ResolveUrl(
        Guid ministryId,
        [FromBody] ResolveBroadcastUrlRequest request,
        CancellationToken cancellationToken = default)
    {
        _ = ministryId;
        var result = await broadcastService.ResolveUrlAsync(request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPut("{broadcastId:guid}/links")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> UpsertPlatformLink(
        Guid ministryId,
        Guid broadcastId,
        [FromBody] UpsertPlatformLinkRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.UpsertPlatformLinkAsync(ministryId, broadcastId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("{broadcastId:guid}/links/{platform}")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemovePlatformLink(
        Guid ministryId,
        Guid broadcastId,
        LivePlatform platform,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.RemovePlatformLinkAsync(ministryId, broadcastId, platform, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/schedule")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Schedule(
        Guid ministryId,
        Guid broadcastId,
        [FromBody] ScheduleBroadcastRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.ScheduleAsync(ministryId, broadcastId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/go-live")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> GoLive(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.GoLiveAsync(ministryId, broadcastId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/end")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> End(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.EndAsync(ministryId, broadcastId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/archive")]
    [HasPermission(Permissions.Broadcasting.LivesManage)]
    [ProducesResponseType(typeof(LiveBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Archive(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.ArchiveAsync(ministryId, broadcastId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("{broadcastId:guid}")]
    [HasPermission(Permissions.Broadcasting.LivesDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.DeleteAsync(ministryId, broadcastId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicBroadcasts, cancellationToken);
        }

        return ToActionResult(result);
    }
}
