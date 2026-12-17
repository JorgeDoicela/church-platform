using System.Security.Claims;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Auth;

public sealed class CurrentUserService(IHttpContextAccessor httpContextAccessor) : ICurrentUserService
{
    public Guid? UserId
    {
        get
        {
            var sub = httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier)
                      ?? httpContextAccessor.HttpContext?.User.FindFirstValue("sub");
            return Guid.TryParse(sub, out var id) ? id : null;
        }
    }

    public string? Email => httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.Email);

    public bool IsSuperAdmin => string.Equals(
        httpContextAccessor.HttpContext?.User.FindFirstValue("is_super_admin"),
        "true",
        StringComparison.OrdinalIgnoreCase);

    public bool IsAuthenticated => httpContextAccessor.HttpContext?.User.Identity?.IsAuthenticated == true;
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public sealed class HasPermissionAttribute : AuthorizeAttribute
{
    public const string PolicyPrefix = "Permission:";

    public HasPermissionAttribute(string permission)
    {
        Policy = $"{PolicyPrefix}{permission}";
    }
}

public sealed record PermissionRequirement(string Permission) : IAuthorizationRequirement;

public sealed class PermissionAuthorizationPolicyProvider(IOptions<AuthorizationOptions> options)
    : DefaultAuthorizationPolicyProvider(options)
{
    public override async Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
    {
        if (policyName.StartsWith(HasPermissionAttribute.PolicyPrefix, StringComparison.Ordinal))
        {
            var permission = policyName[HasPermissionAttribute.PolicyPrefix.Length..];
            return new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .AddRequirements(new PermissionRequirement(permission))
                .Build();
        }

        return await base.GetPolicyAsync(policyName);
    }
}

public sealed class PermissionAuthorizationHandler(
    IServiceScopeFactory serviceScopeFactory,
    IHttpContextAccessor httpContextAccessor,
    IMemoryCache memoryCache) : AuthorizationHandler<PermissionRequirement>
{
    private static readonly TimeSpan PermissionCacheDuration = TimeSpan.FromSeconds(30);

    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        PermissionRequirement requirement)
    {
        var sub = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? context.User.FindFirstValue("sub");

        if (!Guid.TryParse(sub, out var userId))
        {
            return;
        }

        Guid? ministryId = null;
        var routeValues = httpContextAccessor.HttpContext?.Request.RouteValues;
        if (routeValues is not null &&
            routeValues.TryGetValue("ministryId", out var rawMinistryId) &&
            Guid.TryParse(rawMinistryId?.ToString(), out var parsedMinistryId))
        {
            ministryId = parsedMinistryId;
        }

        var cacheKey = $"rbac:perm:{userId:N}:{ministryId?.ToString("N") ?? "global"}:{requirement.Permission}";

        var hasPermission = await memoryCache.GetOrCreateAsync(cacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = PermissionCacheDuration;

            using var scope = serviceScopeFactory.CreateScope();
            var userRepository = scope.ServiceProvider.GetRequiredService<IUserRepository>();

            return await userRepository.HasPermissionAsync(
                userId,
                requirement.Permission,
                ministryId,
                httpContextAccessor.HttpContext?.RequestAborted ?? CancellationToken.None);
        });

        if (hasPermission)
        {
            context.Succeed(requirement);
        }
    }
}
