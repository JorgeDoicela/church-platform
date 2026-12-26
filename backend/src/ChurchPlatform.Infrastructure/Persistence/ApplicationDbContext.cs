using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Schedules;
using ChurchPlatform.Domain.Sermons;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence;

public sealed class ApplicationDbContext(
    DbContextOptions<ApplicationDbContext> options,
    ICurrentUserService currentUserService,
    IDateTimeProvider dateTimeProvider) : DbContext(options), IUnitOfWork
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Ministry> Ministries => Set<Ministry>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Permission> Permissions => Set<Permission>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<UserMinistryRole> UserMinistryRoles => Set<UserMinistryRole>();
    public DbSet<UserPasskey> UserPasskeys => Set<UserPasskey>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();

    public DbSet<MediaProject> MediaProjects => Set<MediaProject>();
    public DbSet<CoordinationTask> CoordinationTasks => Set<CoordinationTask>();

    public DbSet<LiveBroadcast> LiveBroadcasts => Set<LiveBroadcast>();
    public DbSet<BroadcastPlatformLink> BroadcastPlatformLinks => Set<BroadcastPlatformLink>();
    public DbSet<BroadcastMetricSnapshot> BroadcastMetricSnapshots => Set<BroadcastMetricSnapshot>();
    public DbSet<BroadcastEngagementEvent> BroadcastEngagementEvents => Set<BroadcastEngagementEvent>();
    public DbSet<BroadcastPrayerRequest> BroadcastPrayerRequests => Set<BroadcastPrayerRequest>();

    public DbSet<SermonSeries> SermonSeries => Set<SermonSeries>();
    public DbSet<Sermon> Sermons => Set<Sermon>();

    public DbSet<ServiceSchedule> ServiceSchedules => Set<ServiceSchedule>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = dateTimeProvider.UtcNow;
        var userId = currentUserService.UserId;

        foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.SetCreatedAudit(now, userId);
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.SetUpdatedAudit(now, userId);
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }

    public async Task ExecuteInTransactionAsync(Func<CancellationToken, Task> operation, CancellationToken cancellationToken = default)
    {
        if (Database.CurrentTransaction is not null)
        {
            await operation(cancellationToken);
            return;
        }

        var strategy = Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await Database.BeginTransactionAsync(cancellationToken);
            await operation(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });
    }
}
