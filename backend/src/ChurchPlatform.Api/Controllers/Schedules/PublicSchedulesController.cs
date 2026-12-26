using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Schedules.DTOs;
using ChurchPlatform.Application.Schedules.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;

namespace ChurchPlatform.Api.Controllers.Schedules;

[AllowAnonymous]
[Route("api/public/schedules")]
public sealed class PublicSchedulesController(IServiceScheduleService scheduleService) : ApiControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = OutputCachePolicies.PublicSchedules)]
    [ProducesResponseType(typeof(IReadOnlyList<PublicServiceScheduleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(CancellationToken cancellationToken = default)
    {
        var result = await scheduleService.ListPublicAsync(cancellationToken);
        return ToActionResult(result);
    }
}
