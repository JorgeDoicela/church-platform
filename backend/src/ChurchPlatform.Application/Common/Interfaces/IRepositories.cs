using ChurchPlatform.Domain.Communications;
using ChurchPlatform.Domain.Identity;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByIdWithRolesAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<User?> GetByEmailWithRolesAsync(string email, CancellationToken cancellationToken = default);
    Task<User?> GetByIdentifierWithRolesAsync(string identifier, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<string>> GetEffectivePermissionsAsync(Guid userId, Guid? ministryId, CancellationToken cancellationToken = default);
    Task<bool> HasPermissionAsync(Guid userId, string permissionCode, Guid? ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(User user, CancellationToken cancellationToken = default);
}

public interface IPasskeyRepository
{
    Task<IReadOnlyList<UserPasskey>> ListByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<UserPasskey>> ListByUserHandleAsync(byte[] userHandle, CancellationToken cancellationToken = default);
    Task<UserPasskey?> GetByIdForUserAsync(Guid passkeyId, Guid userId, CancellationToken cancellationToken = default);
    Task<UserPasskey?> GetByCredentialIdAsync(byte[] credentialId, CancellationToken cancellationToken = default);
    Task<bool> ExistsByCredentialIdAsync(byte[] credentialId, CancellationToken cancellationToken = default);
    Task AddAsync(UserPasskey passkey, CancellationToken cancellationToken = default);
    void Remove(UserPasskey passkey);
}

public interface IPasswordResetTokenRepository
{
    Task<PasswordResetToken?> GetByTokenHashWithUserAsync(string tokenHash, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PasswordResetToken>> ListActiveByUserIdAsync(Guid userId, DateTimeOffset nowUtc, CancellationToken cancellationToken = default);
    Task AddAsync(PasswordResetToken token, CancellationToken cancellationToken = default);
}

public interface IMinistryRepository
{
    Task<Ministry?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Ministry?> GetByCodeAsync(string code, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Ministry>> ListActiveAsync(CancellationToken cancellationToken = default);
}

public interface IMediaProjectRepository
{
    Task<MediaProject?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<MediaProject>> ListByMinistryAsync(Guid ministryId, bool includeArchived, CancellationToken cancellationToken = default);
    Task AddAsync(MediaProject project, CancellationToken cancellationToken = default);
}

public interface IMediaAssetRepository
{
    Task<MediaAsset?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<MediaAsset>> ListByIdsAsync(Guid ministryId, IReadOnlyCollection<Guid> ids, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<MediaAsset>> ListByMinistryAsync(Guid ministryId, Guid? projectId, MediaAssetType? assetType, CancellationToken cancellationToken = default);
    Task AddAsync(MediaAsset asset, CancellationToken cancellationToken = default);
}

public interface IMediaJobRepository
{
    Task<MediaJob?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<MediaJob>> ListByMinistryAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<MediaJob>> ListPendingOrInterruptedAsync(CancellationToken cancellationToken = default);
    Task AddAsync(MediaJob job, CancellationToken cancellationToken = default);
}

public interface ICoordinationTaskRepository
{
    Task<CoordinationTask?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CoordinationTask>> ListByMinistryAsync(Guid ministryId, Guid? projectId, CancellationToken cancellationToken = default);
    Task AddAsync(CoordinationTask task, CancellationToken cancellationToken = default);
}
