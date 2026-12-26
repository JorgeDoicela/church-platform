using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Sermons.DTOs;
using ChurchPlatform.Application.Sermons.Services;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Sermons;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Sermons;

[Route("api/ministries/{ministryId:guid}/sermons")]
public sealed class SermonsController(
    ISermonService sermonService,
    IPublicImageStorageService imageStorageService,
    IOutputCacheStore outputCacheStore) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Sermons.CatalogRead)]
    [ProducesResponseType(typeof(IReadOnlyList<SermonDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] SermonStatus? status = null,
        [FromQuery] Guid? seriesId = null,
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.ListByMinistryAsync(ministryId, status, seriesId, search, cancellationToken);
        return ToActionResult(result);
    }

    [HttpGet("{sermonId:guid}")]
    [HasPermission(Permissions.Sermons.CatalogRead)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(
        Guid ministryId,
        Guid sermonId,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.GetByIdAsync(ministryId, sermonId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Create(
        Guid ministryId,
        [FromBody] CreateSermonRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.CreateAsync(ministryId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { ministryId, sermonId = result.Value.Id }, result.Value);
        }

        return HandleFailure(result.Error);
    }

    [HttpPut("{sermonId:guid}")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Update(
        Guid ministryId,
        Guid sermonId,
        [FromBody] UpdateSermonRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.UpdateAsync(ministryId, sermonId, request, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{sermonId:guid}/publish")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Publish(
        Guid ministryId,
        Guid sermonId,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.PublishAsync(ministryId, sermonId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{sermonId:guid}/unpublish")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Unpublish(
        Guid ministryId,
        Guid sermonId,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.UnpublishAsync(ministryId, sermonId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{sermonId:guid}/archive")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Archive(
        Guid ministryId,
        Guid sermonId,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.ArchiveAsync(ministryId, sermonId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("{sermonId:guid}/feature")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(SermonDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> SetFeatured(
        Guid ministryId,
        Guid sermonId,
        [FromQuery] bool featured = true,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.SetFeaturedAsync(ministryId, sermonId, featured, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }

    [HttpPost("resolve-video-url")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [ProducesResponseType(typeof(ResolveSermonVideoUrlResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> ResolveVideoUrl(
        Guid ministryId,
        [FromBody] ResolveSermonVideoUrlRequest request,
        CancellationToken cancellationToken = default)
    {
        _ = ministryId;
        var result = await sermonService.ResolveVideoUrlAsync(request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("upload-image")]
    [HasPermission(Permissions.Sermons.CatalogManage)]
    [RequestSizeLimit(10_485_760)]
    [ProducesResponseType(typeof(UploadSermonImageResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadImage(
        Guid ministryId,
        IFormFile? file,
        [FromForm] string category = "sermons",
        [FromForm] string? slugHint = null,
        CancellationToken cancellationToken = default)
    {
        _ = ministryId;
        if (file is null || file.Length == 0)
        {
            return HandleFailure(Domain.Common.Error.Validation("PublicImage.EmptyFile", "Debes seleccionar una imagen para subir."));
        }

        var safeCategory = string.Equals(category, "series", StringComparison.OrdinalIgnoreCase)
            ? "series"
            : "sermons";

        await using var stream = file.OpenReadStream();
        var result = await imageStorageService.SaveAsWebpAsync(
            stream,
            file.FileName,
            safeCategory,
            slugHint,
            cancellationToken);

        if (result.IsFailure)
        {
            return HandleFailure(result.Error);
        }

        var stored = result.Value;
        var dto = new UploadSermonImageResponse(stored.RelativeUrl, stored.FileName, stored.SizeBytes, stored.ContentType);
        return StatusCode(StatusCodes.Status201Created, dto);
    }

    [HttpDelete("{sermonId:guid}")]
    [HasPermission(Permissions.Sermons.CatalogDelete)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        Guid ministryId,
        Guid sermonId,
        CancellationToken cancellationToken = default)
    {
        var result = await sermonService.DeleteAsync(ministryId, sermonId, cancellationToken);
        if (result.IsSuccess)
        {
            await outputCacheStore.EvictByTagAsync(OutputCachePolicies.PublicSermons, cancellationToken);
        }

        return ToActionResult(result);
    }
}
