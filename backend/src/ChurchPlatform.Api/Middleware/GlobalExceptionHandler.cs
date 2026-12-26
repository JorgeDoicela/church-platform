using ChurchPlatform.Domain.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Api.Middleware;

public sealed class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is OperationCanceledException && httpContext.RequestAborted.IsCancellationRequested)
        {
            logger.LogDebug("Request {TraceId} {Method} {Path} was canceled by the client.",
                httpContext.TraceIdentifier, httpContext.Request.Method, httpContext.Request.Path);
            httpContext.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
            return true;
        }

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
        else if (exception is DbUpdateConcurrencyException concurrencyEx)
        {
            logger.LogWarning(concurrencyEx, "Database concurrency conflict on request {TraceId} {Method} {Path}",
                traceId, httpContext.Request.Method, httpContext.Request.Path);

            problem = new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Concurrency.Conflict",
                Detail = "El registro fue modificado por otro usuario. Recarga los datos e intenta nuevamente.",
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
                Detail = "Ocurrió un error inesperado al procesar la solicitud.",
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
