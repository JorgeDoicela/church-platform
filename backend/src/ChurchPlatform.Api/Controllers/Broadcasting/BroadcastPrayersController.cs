using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Broadcasting.Services;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Controllers.Broadcasting;

[Route("api/ministries/{ministryId:guid}/broadcasts/prayers")]
public sealed class BroadcastPrayersController(IBroadcastPrayerService prayerService) : ApiControllerBase
{
    [HttpGet]
    [HasPermission(Permissions.Broadcasting.PrayersRead)]
    [ProducesResponseType(typeof(IReadOnlyList<BroadcastPrayerRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        Guid ministryId,
        [FromQuery] Guid? broadcastId = null,
        [FromQuery] PrayerRequestStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        var result = await prayerService.ListByMinistryAsync(ministryId, broadcastId, status, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPatch("{prayerId:guid}/status")]
    [HasPermission(Permissions.Broadcasting.PrayersManage)]
    [ProducesResponseType(typeof(BroadcastPrayerRequestDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStatus(
        Guid ministryId,
        Guid prayerId,
        [FromBody] UpdatePrayerRequestStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await prayerService.UpdateStatusAsync(ministryId, prayerId, request, cancellationToken);
        return ToActionResult(result);
    }
}
