using ChurchPlatform.Domain.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ChurchPlatform.Api.Middleware;

public sealed class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var traceId = httpContext.TraceIdentifier;

        ProblemDetails problem;
        if (exception is DomainException domainEx)
        {
            logger.LogWarning(domainEx, "Domain rule violation {Code} on request {TraceId}", domainEx.Code, traceId);

            problem = new ProblemDetails
            {
                Status = StatusCodes.Status422UnprocessableEntity,
                Title = domainEx.Code,
                Detail = domainEx.Message,
                Instance = httpContext.Request.Path,
                Extensions = { ["traceId"] = traceId }
            };
        }
        else
        {
            logger.LogError(exception, "Unhandled exception on request {TraceId} {Method} {Path}",
                traceId, httpContext.Request.Method, httpContext.Request.Path);

            problem = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Internal.ServerError",
                Detail = "An unexpected error occurred while processing the request.",
                Instance = httpContext.Request.Path,
                Extensions = { ["traceId"] = traceId }
            };
        }

        httpContext.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;

        var written = await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = problem,
            Exception = exception
        });

        if (!written)
        {
            await httpContext.Response.WriteAsJsonAsync(
                problem,
                options: null,
                contentType: "application/problem+json",
                cancellationToken: cancellationToken);
        }

        return true;
    }
}
