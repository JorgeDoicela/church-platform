using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Sermons.DTOs;
using ChurchPlatform.Application.Sermons.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Sermons;

[Route("api/ministries/{ministryId:guid}/sermon-series")]
public sealed class SermonSeriesController(
    ISermonSeriesService seriesService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Sermons.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<SermonSeriesDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        CancellationToken cancellationToken = default)
    {
        var result = await seriesService.ListByMinistryAsync(ministryId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonSeriesDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateSermonSeriesRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await seriesService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{seriesId:guid}")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonSeriesDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid seriesId,
        [FromBody] UpdateSermonSeriesRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await seriesService.UpdateAsync(ministryId, seriesId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpDelete("{seriesId:guid}")]
    [HasPermission(Permissions.Sermons.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid seriesId,
        CancellationToken cancellationToken = default)
    {
        var result = await seriesService.DeleteAsync(ministryId, seriesId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }
}
