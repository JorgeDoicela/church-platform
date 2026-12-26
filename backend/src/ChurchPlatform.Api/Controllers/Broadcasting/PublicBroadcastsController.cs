using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Broadcasting.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Broadcasting;

[AllowAnonymous]
[Route("api/public/broadcasts")]
public sealed class PublicBroadcastsController(
    ILiveBroadcastService broadcastService,
    IBroadcastAnalyticsService analyticsService,
    IBroadcastPrayerService prayerService) : ApiControllerBase
{
    [HttpGet("active")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicBroadcasts)]
    [ProducesResponseType(typeof(PublicActiveBroadcastResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetActive(CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.GetPublicActiveAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("archive")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicBroadcasts)]
    [ProducesResponseType(typeof(PublicArchiveResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListArchive(
        [FromQuery] string? series = null,
        [FromQuery] string? speaker = null,
        [FromQuery] string? search = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.ListPublicArchiveAsync(series, speaker, search, page, pageSize, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{slug}")]
    [OutputCache(PolicyName = OutputCachePolicies.PublicBroadcasts)]
    [ProducesResponseType(typeof(PublicBroadcastDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetBySlug(
        string slug,
        CancellationToken cancellationToken = default)
    {
        var result = await broadcastService.GetPublicBySlugAsync(slug, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/events")]
    [EnableRateLimiting(RateLimitingPolicies.PublicTelemetry)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RecordEvent(
        Guid broadcastId,
        [FromBody] RecordEngagementEventRequest request,
        CancellationToken cancellationToken = default)
    {
        var clientIp = ResolveClientIp();
        var userAgent = Request.Headers.UserAgent.ToString();
        var result = await analyticsService.RecordPublicEventAsync(broadcastId, request, clientIp, userAgent, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/prayers")]
    [EnableRateLimiting(RateLimitingPolicies.PublicPrayers)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SubmitPrayer(
        Guid broadcastId,
        [FromBody] SubmitPrayerRequestRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await prayerService.SubmitPublicPrayerAsync(broadcastId, request, cancellationToken);
        return ToActionResult(result);
    }

    private string ResolveClientIp() =>
        HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
}
