using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Controllers.Communications;

[Route("api/ministries/{ministryId:guid}/communications/jobs")]
public sealed class MediaJobsController(IMediaJobService jobService) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Communications.AssetsRead)]
    [ProducesResponseType(typeof(IReadOnlyList<MediaJobDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] Guid? projectId = null,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.ListAsync(ministryId, projectId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{jobId:guid}")]
    [HasPermission(Permissions.Communications.AssetsRead)]
    [ProducesResponseType(typeof(MediaJobDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.GetByIdAsync(ministryId, jobId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("video-cut")]
    [HasPermission(Permissions.Communications.MediaCut)]
    [ProducesResponseType(typeof(MediaJobDto), StatusCodes.Status202Accepted)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> EnqueueVideoCut(
        Guid ministryId,
        [FromBody] EnqueueVideoCutRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.EnqueueVideoCutAsync(ministryId, request, cancellationToken);
        return result.IsSuccess
            ? AcceptedAtAction(nameof(GetById), new { ministryId, jobId = result.Value.Id }, result.Value)
            : HandleFailure(result.Error);
    }

    [HttpPost("audio-align")]
    [HasPermission(Permissions.Communications.MediaAlignAudio)]
    [ProducesResponseType(typeof(MediaJobDto), StatusCodes.Status202Accepted)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> EnqueueAudioAlign(
        Guid ministryId,
        [FromBody] EnqueueAudioAlignRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.EnqueueAudioAlignAsync(ministryId, request, cancellationToken);
        return result.IsSuccess
            ? AcceptedAtAction(nameof(GetById), new { ministryId, jobId = result.Value.Id }, result.Value)
            : HandleFailure(result.Error);
    }

    [HttpPost("audio-normalize/batch")]
    [HasPermission(Permissions.Communications.MediaAlignAudio)]
    [ProducesResponseType(typeof(BatchMediaJobsResponse), StatusCodes.Status202Accepted)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> EnqueueBatchAudioNormalize(
        Guid ministryId,
        [FromBody] EnqueueBatchAudioNormalizeRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.EnqueueBatchAudioNormalizeAsync(ministryId, request, cancellationToken);
        return result.IsSuccess
            ? Accepted(result.Value)
            : HandleFailure(result.Error);
    }

    [HttpPost("external-download/inspect")]
    [HasPermission(Permissions.Communications.MediaDownloadExternal)]
    [ProducesResponseType(typeof(ExternalMediaMetadataDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> InspectExternalMedia(
        Guid ministryId,
        [FromBody] InspectExternalMediaRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.InspectExternalMediaAsync(ministryId, request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("external-download")]
    [HasPermission(Permissions.Communications.MediaDownloadExternal)]
    [ProducesResponseType(typeof(MediaJobDto), StatusCodes.Status202Accepted)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> EnqueueExternalDownload(
        Guid ministryId,
        [FromBody] EnqueueExternalDownloadRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await jobService.EnqueueExternalDownloadAsync(ministryId, request, cancellationToken);
        return result.IsSuccess
            ? AcceptedAtAction(nameof(GetById), new { ministryId, jobId = result.Value.Id }, result.Value)
            : HandleFailure(result.Error);
    }
}
