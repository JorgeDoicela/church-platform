using System.Text;
using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Broadcasting.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Controllers.Broadcasting;

[Route("api/ministries/{ministryId:guid}/broadcasts")]
public sealed class BroadcastAnalyticsController(IBroadcastAnalyticsService analyticsService) : ApiControllerBase
{
    [HttpGet("{broadcastId:guid}/analytics")]
    [HasPermission(Permissions.Broadcasting.AnalyticsRead)]
    [ProducesResponseType(typeof(BroadcastAnalyticsSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetSummary(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await analyticsService.GetBroadcastAnalyticsAsync(ministryId, broadcastId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("{broadcastId:guid}/analytics/manual")]
    [HasPermission(Permissions.Broadcasting.AnalyticsRecordManual)]
    [ProducesResponseType(typeof(MetricTimelinePointDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RecordManualMetrics(
        Guid ministryId,
        Guid broadcastId,
        [FromBody] RecordManualMetricsRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await analyticsService.RecordManualMetricsAsync(ministryId, broadcastId, request, cancellationToken);
        return result.IsSuccess
            ? StatusCode(StatusCodes.Status201Created, result.Value)
            : HandleFailure(result.Error);
    }

    [HttpGet("{broadcastId:guid}/analytics/export.csv")]
    [HasPermission(Permissions.Broadcasting.AnalyticsRead)]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ExportCsv(
        Guid ministryId,
        Guid broadcastId,
        CancellationToken cancellationToken = default)
    {
        var result = await analyticsService.ExportBroadcastCsvAsync(ministryId, broadcastId, cancellationToken);
        if (result.IsFailure)
        {
            return HandleFailure(result.Error);
        }

        var (fileName, content) = result.Value;
        return File(Encoding.UTF8.GetBytes(content), "text/csv; charset=utf-8", fileName);
    }

    [HttpGet("analytics/overview")]
    [HasPermission(Permissions.Broadcasting.AnalyticsRead)]
    [ProducesResponseType(typeof(MinistryAnalyticsOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOverview(
        Guid ministryId,
        [FromQuery] int days = 30,
        CancellationToken cancellationToken = default)
    {
        var result = await analyticsService.GetOverviewAsync(ministryId, days, cancellationToken);
        return ToActionResult(result);
    }
}
