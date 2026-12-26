using ChurchPlatform.Api.Common;
using ChurchPlatform.Application.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ChurchPlatform.Api.Controllers.Identity;

[Route("api/auth/passkeys")]
public sealed class PasskeysController(IPasskeyService passkeyService) : ApiControllerBase
{
    [HttpPost("register/options")]
    [Authorize]
    [ProducesResponseType(typeof(PasskeyChallengeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> BeginRegistration(CancellationToken cancellationToken)
    {
        var result = await passkeyService.BeginRegistrationAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("register/verify")]
    [Authorize]
    [ProducesResponseType(typeof(PasskeySummaryDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> CompleteRegistration(
        [FromBody] PasskeyRegisterVerifyRequest request,
        CancellationToken cancellationToken)
    {
        var result = await passkeyService.CompleteRegistrationAsync(request, cancellationToken);
        if (result.IsFailure)
        {
            return HandleFailure(result.Error);
        }

        return CreatedAtAction(nameof(List), null, result.Value);
    }

    [HttpGet]
    [Authorize]
    [ProducesResponseType(typeof(IReadOnlyList<PasskeySummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> List(CancellationToken cancellationToken)
    {
        var result = await passkeyService.ListCurrentUserPasskeysAsync(cancellationToken);
        return ToActionResult(result);
    }

    [HttpPatch("{passkeyId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(PasskeySummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Rename(
        [FromRoute] Guid passkeyId,
        [FromBody] RenamePasskeyRequest request,
        CancellationToken cancellationToken)
    {
        var result = await passkeyService.RenamePasskeyAsync(passkeyId, request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpDelete("{passkeyId:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid passkeyId,
        CancellationToken cancellationToken)
    {
        var result = await passkeyService.DeletePasskeyAsync(passkeyId, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("login/options")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingPolicies.AuthLogin)]
    [ProducesResponseType(typeof(PasskeyChallengeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> BeginLogin(
        [FromBody] PasskeyLoginOptionsRequest? request,
        CancellationToken cancellationToken)
    {
        var result = await passkeyService.BeginLoginAsync(request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("login/verify")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingPolicies.AuthLogin)]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> CompleteLogin(
        [FromBody] PasskeyLoginVerifyRequest request,
        CancellationToken cancellationToken)
    {
        var result = await passkeyService.CompleteLoginAsync(request, cancellationToken);
        return ToActionResult(result);
    }
}
