using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Sermons.DTOs;
using ChurchPlatform.Application.Sermons.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Sermons;

[AllowAnonymous]
[Route("api/public/sermons")]
public sealed class PublicSermonsController(
    ISermonService sermonService,
    ISermonSeriesService seriesService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSermons)]
    [ProducesResponseType(typeof(PublicSermonCatalogResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        [FromQuery] string? series = null,
        [FromQuery] string? speaker = null,
        [FromQuery] string? bibleBook = null,
        [FromQuery] string? tag = null,
        [FromQuery] string? search = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.ListPublicAsync(
            series, speaker, bibleBook, tag, search, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("featured")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSermons)]
    [ProducesResponseType(typeof(PublicFeaturedSermonsResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFeatured(
        [FromQuery] int recentCount = 3,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.GetPublicFeaturedAsync(recentCount, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("series")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSermons)]
    [ProducesResponseType(typeof(IReadOnlyList<PublicSermonSeriesDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListSeries(CancellationToken cancellationToken = default)
    {
        var result = await seriesService.ListPublicAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{slug}")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSermons)]
    [ProducesResponseType(typeof(PublicSermonDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetBySlug(
        string slug,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.GetPublicBySlugAsync(slug, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("{sermonId:guid}/view")]
    [EnableRateLimiting(RateLimitingPolicies.PublicTelemetry)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RecordView(
        Guid sermonId,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.RecordPublicViewAsync(sermonId, cancellationToken);
        return ToActionResult(result);
    }
}
