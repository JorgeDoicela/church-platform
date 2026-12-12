using ChurchPlatform.Domain.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Middleware;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var traceId = httpContext.TraceIdentifier;

        if (exception is DomainException domainEx)
        {
            logger.LogWarning(domainEx, "Domain rule violation {Code} on request {TraceId}", domainEx.Code, traceId);

            var domainProblem = new ProblemDetails
            {
                Status = StatusCodes.Status422UnprocessableEntity,
                Title = domainEx.Code,
                Detail = domainEx.Message,
                Instance = httpContext.Request.Path,
                Extensions = { ["traceId"] = traceId }
            };

            httpContext.Response.StatusCode = StatusCodes.Status422UnprocessableEntity;
            await httpContext.Response.WriteAsJsonAsync(domainProblem, cancellationToken);
            return true;
        }

        logger.LogError(exception, "Unhandled exception on request {TraceId} {Method} {Path}",
            traceId, httpContext.Request.Method, httpContext.Request.Path);

        var serverProblem = new ProblemDetails
        {
            Status = StatusCodes.Status500InternalServerError,
            Title = "Internal.ServerError",
            Detail = "An unexpected error occurred while processing the request.",
            Instance = httpContext.Request.Path,
            Extensions = { ["traceId"] = traceId }
        };

        httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await httpContext.Response.WriteAsJsonAsync(serverProblem, cancellationToken);
        return true;
    }
}
