using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Persistence;

public sealed class DbInitializer(
    ApplicationDbContext dbContext,
    IPasswordHasher passwordHasher,
    ILogger<DbInitializer> logger)
{
    public async Task SeedAsync(string? bootstrapAdminEmail, string? bootstrapAdminPassword, CancellationToken cancellationToken = default)
    {
        var existingPermissions = await dbContext.Permissions
            .ToDictionaryAsync(p => p.Code, cancellationToken);

        foreach (var (code, module, description) in Permissions.All())
        {
            if (!existingPermissions.ContainsKey(code))
            {
                var permission = Permission.Create(code, module, description);
                await dbContext.Permissions.AddAsync(permission, cancellationToken);
                existingPermissions[code] = permission;
            }
        }

        var commsMinistry = await dbContext.Ministries
            .FirstOrDefaultAsync(m => m.Code == "communications", cancellationToken);

        if (commsMinistry is null)
        {
            commsMinistry = Ministry.Create(
                "communications",
                "Communications",
                "Media production, video editing, audio alignment, asset library and team coordination.");
            await dbContext.Ministries.AddAsync(commsMinistry, cancellationToken);
        }

        var leaderRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Communications Leader", cancellationToken);

        if (leaderRole is null)
        {
            leaderRole = Role.Create("Communications Leader", "Full operational access to Communications ministry.", isSystemRole: true);
            await dbContext.Roles.AddAsync(leaderRole, cancellationToken);
        }

        foreach (var perm in existingPermissions.Values.Where(p => p.Module is "Communications" or "Broadcasting" or "Sermons" or "Schedules"))
        {
            leaderRole.GrantPermission(perm.Id);
        }

        var volunteerRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Communications Volunteer", cancellationToken);

        if (volunteerRole is null)
        {
            volunteerRole = Role.Create("Communications Volunteer", "Read, upload, download and task coordination access.", isSystemRole: true);
            await dbContext.Roles.AddAsync(volunteerRole, cancellationToken);
        }

        string[] volunteerPermCodes =
        [
            Permissions.Communications.ProjectsRead,
            Permissions.Communications.AssetsRead,
            Permissions.Communications.AssetsUpload,
            Permissions.Communications.AssetsDownload,
            Permissions.Communications.TasksRead,
            Permissions.Communications.TasksManage,
            Permissions.Broadcasting.LivesRead,
            Permissions.Broadcasting.AnalyticsRead,
            Permissions.Sermons.CatalogRead,
            Permissions.Schedules.CatalogRead
        ];

        foreach (var code in volunteerPermCodes)
        {
            if (existingPermissions.TryGetValue(code, out var perm))
            {
                volunteerRole.GrantPermission(perm.Id);
            }
        }

        if (!string.IsNullOrWhiteSpace(bootstrapAdminEmail) && !string.IsNullOrWhiteSpace(bootstrapAdminPassword))
        {
            var normalizedEmail = bootstrapAdminEmail.Trim().ToLowerInvariant();
            var adminExists = await dbContext.Users.AnyAsync(u => u.Email == normalizedEmail, cancellationToken);
            if (!adminExists)
            {
                var admin = User.Create(normalizedEmail, "Platform Administrator", passwordHasher.Hash(bootstrapAdminPassword), isSuperAdmin: true);
                admin.AssignRole(leaderRole.Id, commsMinistry.Id);
                await dbContext.Users.AddAsync(admin, cancellationToken);
                logger.LogInformation("Bootstrap super administrator account created for {Email}.", normalizedEmail);
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
