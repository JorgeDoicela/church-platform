using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Domain.Communications;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Controllers.Communications;

[Route("api/ministries/{ministryId:guid}/communications/assets")]
public sealed class AssetsController(IMediaAssetService assetService) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Communications.AssetsRead)]
    [ProducesResponseType(typeof(IReadOnlyList<MediaAssetDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] Guid? projectId = null,
        [FromQuery] MediaAssetType? assetType = null,
        CancellationToken cancellationToken = default)
    {
        var result = await assetService.ListAsync(ministryId, projectId, assetType, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("upload")]
    [HasPermission(Permissions.Communications.AssetsUpload)]
    [RequestSizeLimit(2L * 1024 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 2L * 1024 * 1024 * 1024)]
    [ProducesResponseType(typeof(MediaAssetDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Upload(
        Guid ministryId,
        [FromForm] IFormFile file,
        [FromForm] MediaAssetType assetType,
        [FromForm] Guid? mediaProjectId = null,
        [FromForm] string[]? tags = null,
        CancellationToken cancellationToken = default)
    {
        if (file is null || file.Length == 0)
        {
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Communications.Asset.EmptyFile",
                detail: "Debes adjuntar un archivo multimedia válido y no vacío.");
        }

        var request = new UploadAssetStreamRequest(
            mediaProjectId,
            file.FileName,
            string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType,
            file.Length,
            assetType,
            tags);

        await using var stream = file.OpenReadStream();
        var result = await assetService.UploadAsync(ministryId, request, stream, cancellationToken);

        return result.IsSuccess
            ? CreatedAtAction(nameof(List), new { ministryId }, result.Value)
            : HandleFailure(result.Error);
    }

    [HttpGet("{assetId:guid}/download")]
    [HasPermission(Permissions.Communications.AssetsDownload)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Download(
        Guid ministryId,
        Guid assetId,
        CancellationToken cancellationToken = default)
    {
        var result = await assetService.OpenDownloadAsync(ministryId, assetId, cancellationToken);
        if (result.IsFailure)
        {
            return HandleFailure(result.Error);
        }

        var file = result.Value;
        return File(file.Content, file.ContentType, file.FileName, enableRangeProcessing: true);
    }

    [HttpPost("download-zip")]
    [HasPermission(Permissions.Communications.AssetsDownload)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadZip(
        Guid ministryId,
        [FromBody] DownloadAssetsZipRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await assetService.CreateBatchZipAsync(ministryId, request, cancellationToken);
        if (result.IsFailure)
        {
            return HandleFailure(result.Error);
        }

        var file = result.Value;
        return File(file.Content, file.ContentType, file.FileName);
    }

    [HttpDelete("{assetId:guid}")]
    [HasPermission(Permissions.Communications.AssetsDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid assetId,
        CancellationToken cancellationToken = default)
    {
        var result = await assetService.DeleteAsync(ministryId, assetId, cancellationToken);
        return result.IsSuccess ? NoContent() : HandleFailure(result.Error);
    }

    [HttpPost("delete-batch")]
    [HasPermission(Permissions.Communications.AssetsDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteBatch(
        Guid ministryId,
        [FromBody] DeleteAssetsBatchRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await assetService.DeleteBatchAsync(ministryId, request, cancellationToken);
        return result.IsSuccess ? NoContent() : HandleFailure(result.Error);
    }
}
