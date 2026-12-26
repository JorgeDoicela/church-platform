using System.Net;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using ChurchPlatform.Api.Common;
using ChurchPlatform.Api.Middleware;
using ChurchPlatform.Application;
using ChurchPlatform.Infrastructure;
using ChurchPlatform.Infrastructure.Persistence;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

if (!builder.Environment.IsDevelopment())
{
    var externalConfigPath = Environment.GetEnvironmentVariable("CHURCH_PLATFORM_CONFIG_FILE")
        ?? $"/etc/church_platform/appsettings.{builder.Environment.EnvironmentName}.json";

    builder.Configuration
        .AddJsonFile(externalConfigPath, optional: true, reloadOnChange: false)
        .AddEnvironmentVariables()
        .AddCommandLine(args);
}

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddControllers(options =>
    {
        var messages = options.ModelBindingMessageProvider;
        messages.SetValueMustNotBeNullAccessor(_ => "Este campo es obligatorio.");
        messages.SetMissingBindRequiredValueAccessor(name => $"El parámetro '{name}' es obligatorio.");
        messages.SetMissingKeyOrValueAccessor(() => "Se requiere un valor.");
        messages.SetValueIsInvalidAccessor(value => $"El valor '{value}' no es válido.");
        messages.SetValueMustBeANumberAccessor(name => $"El campo '{name}' debe ser un número válido.");
        messages.SetMissingRequestBodyRequiredValueAccessor(() => "El cuerpo de la solicitud es obligatorio.");
        messages.SetNonPropertyValueMustBeANumberAccessor(() => "El valor debe ser numérico.");
        messages.SetAttemptedValueIsInvalidAccessor((value, name) => $"El valor '{value}' no es válido para '{name}'.");
        messages.SetUnknownValueIsInvalidAccessor(name => $"El valor proporcionado no es válido para '{name}'.");
    })
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var problemDetails = new ValidationProblemDetails(context.ModelState)
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Validation.Failed",
                Detail = "Uno o más campos contienen errores de validación.",
                Instance = context.HttpContext.Request.Path,
                Extensions = { ["traceId"] = context.HttpContext.TraceIdentifier }
            };
            return new BadRequestObjectResult(problemDetails)
            {
                ContentTypes = { "application/problem+json" }
            };
        };
    });

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
    options.KnownProxies.Clear();
    options.KnownProxies.Add(IPAddress.Loopback);
    options.KnownProxies.Add(IPAddress.IPv6Loopback);
});

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
});
builder.Services.AddOutputCache(options =>
{
    options.SizeLimit = 16 * 1024 * 1024;
    options.MaximumBodySize = 512 * 1024;

    options.AddPolicy(OutputCachePolicies.PublicSchedules, policy =>
        policy.Expire(TimeSpan.FromMinutes(5))
            .SetVaryByHeader("Origin")
            .Tag(OutputCachePolicies.PublicSchedules));

    options.AddPolicy(OutputCachePolicies.PublicSermons, policy =>
        policy.Expire(TimeSpan.FromMinutes(2))
            .SetVaryByQuery("*")
            .SetVaryByHeader("Origin")
            .Tag(OutputCachePolicies.PublicSermons));

    options.AddPolicy(OutputCachePolicies.PublicBroadcasts, policy =>
        policy.Expire(TimeSpan.FromSeconds(30))
            .SetVaryByQuery("*")
            .SetVaryByHeader("Origin")
            .Tag(OutputCachePolicies.PublicBroadcasts));
});
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("postgresql");

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
    {
        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status429TooManyRequests,
            Title = "RateLimit.Exceeded",
            Detail = "Demasiadas solicitudes. Por favor, espera un momento antes de intentar nuevamente.",
            Instance = context.HttpContext.Request.Path,
            Extensions = { ["traceId"] = context.HttpContext.TraceIdentifier }
        };

        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: "application/problem+json",
            cancellationToken: cancellationToken);
    };

    options.AddPolicy(RateLimitingPolicies.PublicTelemetry, httpContext =>
        RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: ResolveClientIp(httpContext),
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
                SegmentsPerWindow = 4,
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0
            }));

    options.AddPolicy(RateLimitingPolicies.PublicPrayers, httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ResolveClientIp(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(10),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0
            }));

    options.AddPolicy(RateLimitingPolicies.AuthLogin, httpContext =>
        RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: ResolveClientIp(httpContext),
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                SegmentsPerWindow = 2,
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0
            }));

    options.AddPolicy(RateLimitingPolicies.AuthPasswordReset, httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ResolveClientIp(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(10),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0
            }));
});

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:4200"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseForwardedHeaders();
app.UseExceptionHandler();

if (builder.Configuration.GetValue<bool>("Database:AutoMigrateOnStartup") || app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    if (builder.Configuration.GetValue<bool>("Database:AutoMigrateOnStartup"))
    {
        await dbContext.Database.MigrateAsync();
    }

    var initializer = scope.ServiceProvider.GetRequiredService<DbInitializer>();
    var bootstrapAdmins = builder.Configuration
        .GetSection("BootstrapAdmins")
        .Get<List<BootstrapAdminSeed>>() ?? [];

    var legacyAdminEmail = builder.Configuration["BootstrapAdmin:Email"];
    var legacyAdminPassword = builder.Configuration["BootstrapAdmin:Password"];
    if (!string.IsNullOrWhiteSpace(legacyAdminEmail) && !string.IsNullOrWhiteSpace(legacyAdminPassword))
    {
        bootstrapAdmins.Add(new BootstrapAdminSeed(legacyAdminEmail, legacyAdminPassword));
    }

    await initializer.SeedAsync(bootstrapAdmins);

    if (app.Environment.IsDevelopment() || builder.Configuration.GetValue("Database:SeedInitialCorpus", true))
    {
        var corpusSeeder = scope.ServiceProvider.GetRequiredService<DevelopmentCorpusSeeder>();
        await corpusSeeder.SeedAsync();
    }
}

app.UseResponseCompression();
app.UseCors("FrontendPolicy");
app.UseRateLimiter();
app.UseOutputCache();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");

app.Run();

static string ResolveClientIp(HttpContext httpContext) =>
    httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
