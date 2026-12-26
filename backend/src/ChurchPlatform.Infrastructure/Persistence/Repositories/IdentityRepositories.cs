using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class UserRepository(ApplicationDbContext dbContext) : IUserRepository
{
    public Task<User?> GetByIdWithRolesAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        return dbContext.Users
            .AsSplitQuery()
            .Include(u => u.MinistryRoles)
                .ThenInclude(mr => mr.Role)
            .Include(u => u.MinistryRoles)
                .ThenInclude(mr => mr.Ministry)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
    }

    public Task<User?> GetByEmailWithRolesAsync(string email, CancellationToken cancellationToken = default)
    {
        return dbContext.Users
            .AsSplitQuery()
            .Include(u => u.MinistryRoles)
                .ThenInclude(mr => mr.Role)
            .Include(u => u.MinistryRoles)
                .ThenInclude(mr => mr.Ministry)
            .FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
    }

    public Task<User?> GetByIdentifierWithRolesAsync(string identifier, CancellationToken cancellationToken = default)
    {
        var normalized = identifier.Trim().ToLowerInvariant();
        var query = dbContext.Users
            .AsSplitQuery()
            .Include(u => u.MinistryRoles)
                .ThenInclude(mr => mr.Role)
            .Include(u => u.MinistryRoles)
                .ThenInclude(mr => mr.Ministry);

        return normalized.Contains('@')
            ? query.FirstOrDefaultAsync(u => u.Email == normalized, cancellationToken)
            : query.FirstOrDefaultAsync(u => u.Username == normalized, cancellationToken);
    }

    public async Task<IReadOnlyCollection<string>> GetEffectivePermissionsAsync(Guid userId, Guid? ministryId, CancellationToken cancellationToken = default)
    {
        var isSuperAdmin = await dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == userId && u.IsActive)
            .Select(u => u.IsSuperAdmin)
            .FirstOrDefaultAsync(cancellationToken);

        if (isSuperAdmin)
        {
            return await dbContext.Permissions
                .AsNoTracking()
                .Select(p => p.Code)
                .ToArrayAsync(cancellationToken);
        }

        var query = dbContext.UserMinistryRoles
            .AsNoTracking()
            .Where(umr => umr.UserId == userId);

        if (ministryId.HasValue)
        {
            query = query.Where(umr => umr.MinistryId == null || umr.MinistryId == ministryId.Value);
        }

        return await query
            .SelectMany(umr => umr.Role.RolePermissions)
            .Select(rp => rp.Permission.Code)
            .Distinct()
            .ToArrayAsync(cancellationToken);
    }

    public async Task<bool> HasPermissionAsync(Guid userId, string permissionCode, Guid? ministryId, CancellationToken cancellationToken = default)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == userId && u.IsActive)
            .Select(u => new { u.IsSuperAdmin })
            .FirstOrDefaultAsync(cancellationToken);

        if (user is null)
        {
            return false;
        }

        if (user.IsSuperAdmin)
        {
            return true;
        }

        var query = dbContext.UserMinistryRoles
            .AsNoTracking()
            .Where(umr => umr.UserId == userId);

        if (ministryId.HasValue)
        {
            query = query.Where(umr => umr.MinistryId == null || umr.MinistryId == ministryId.Value);
        }

        return await query
            .SelectMany(umr => umr.Role.RolePermissions)
            .AnyAsync(rp => rp.Permission.Code == permissionCode, cancellationToken);
    }

    public Task AddAsync(User user, CancellationToken cancellationToken = default)
    {
        return dbContext.Users.AddAsync(user, cancellationToken).AsTask();
    }
}

public sealed class PasskeyRepository(ApplicationDbContext dbContext) : IPasskeyRepository
{
    public async Task<IReadOnlyList<UserPasskey>> ListByUserIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        return await dbContext.UserPasskeys
            .AsNoTracking()
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.LastUsedAtUtc ?? p.CreatedAtUtc)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<UserPasskey>> ListByUserHandleAsync(byte[] userHandle, CancellationToken cancellationToken = default)
    {
        return await dbContext.UserPasskeys
            .AsNoTracking()
            .Where(p => p.UserHandle == userHandle)
            .ToArrayAsync(cancellationToken);
    }

    public Task<UserPasskey?> GetByIdForUserAsync(Guid passkeyId, Guid userId, CancellationToken cancellationToken = default)
    {
        return dbContext.UserPasskeys
            .FirstOrDefaultAsync(p => p.Id == passkeyId && p.UserId == userId, cancellationToken);
    }

    public Task<UserPasskey?> GetByCredentialIdAsync(byte[] credentialId, CancellationToken cancellationToken = default)
    {
        return dbContext.UserPasskeys
            .FirstOrDefaultAsync(p => p.CredentialId == credentialId, cancellationToken);
    }

    public Task<bool> ExistsByCredentialIdAsync(byte[] credentialId, CancellationToken cancellationToken = default)
    {
        return dbContext.UserPasskeys
            .AsNoTracking()
            .AnyAsync(p => p.CredentialId == credentialId, cancellationToken);
    }

    public Task AddAsync(UserPasskey passkey, CancellationToken cancellationToken = default)
    {
        return dbContext.UserPasskeys.AddAsync(passkey, cancellationToken).AsTask();
    }

    public void Remove(UserPasskey passkey)
    {
        dbContext.UserPasskeys.Remove(passkey);
    }
}

public sealed class PasswordResetTokenRepository(ApplicationDbContext dbContext) : IPasswordResetTokenRepository
{
    public Task<PasswordResetToken?> GetByTokenHashWithUserAsync(string tokenHash, CancellationToken cancellationToken = default)
    {
        return dbContext.PasswordResetTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);
    }

    public async Task<IReadOnlyList<PasswordResetToken>> ListActiveByUserIdAsync(
        Guid userId,
        DateTimeOffset nowUtc,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.PasswordResetTokens
            .Where(t => t.UserId == userId
                && t.UsedAtUtc == null
                && t.RevokedAtUtc == null
                && t.ExpiresAtUtc > nowUtc)
            .ToArrayAsync(cancellationToken);
    }

    public Task AddAsync(PasswordResetToken token, CancellationToken cancellationToken = default)
    {
        return dbContext.PasswordResetTokens.AddAsync(token, cancellationToken).AsTask();
    }
}

public sealed class MinistryRepository(ApplicationDbContext dbContext) : IMinistryRepository
{
    public Task<Ministry?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return dbContext.Ministries.FirstOrDefaultAsync(m => m.Id == id, cancellationToken);
    }

    public Task<Ministry?> GetByCodeAsync(string code, CancellationToken cancellationToken = default)
    {
        var normalized = code.Trim().ToLowerInvariant();
        return dbContext.Ministries.AsNoTracking().FirstOrDefaultAsync(m => m.Code == normalized, cancellationToken);
    }

    public async Task<IReadOnlyList<Ministry>> ListActiveAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.Ministries
            .AsNoTracking()
            .Where(m => m.IsActive)
            .OrderBy(m => m.Name)
            .ToArrayAsync(cancellationToken);
    }
}
