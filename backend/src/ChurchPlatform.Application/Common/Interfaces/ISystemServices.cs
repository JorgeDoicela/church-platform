namespace ChurchPlatform.Application.Common.Interfaces;

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

public interface IDateTimeProvider
{
    DateTimeOffset UtcNow { get; }
}

public interface ICurrentUserService
{
    Guid? UserId { get; }
    string? Email { get; }
    bool IsSuperAdmin { get; }
    bool IsAuthenticated { get; }
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}

public sealed record AccessTokenResult(string AccessToken, DateTimeOffset ExpiresAtUtc);

public interface IJwtTokenGenerator
{
    AccessTokenResult GenerateAccessToken(Domain.Identity.User user, IReadOnlyCollection<string> permissions);
}

public interface IFileStorageService
{
    Task SaveStreamAsync(Stream content, string storageKey, CancellationToken cancellationToken = default);
    Task<Stream?> OpenReadStreamAsync(string storageKey, CancellationToken cancellationToken = default);
    Task DownloadToFileAsync(string storageKey, string destinationPath, CancellationToken cancellationToken = default);
    Task UploadFromFileAsync(string sourcePath, string storageKey, string contentType, CancellationToken cancellationToken = default);
    Task DeleteAsync(string storageKey, CancellationToken cancellationToken = default);
    Task<int> DeleteExpiredFilesAsync(TimeSpan maxAge, CancellationToken cancellationToken = default);
}

public interface IMediaJobQueue
{
    ValueTask EnqueueAsync(Guid mediaJobId, CancellationToken cancellationToken = default);
}

public sealed record PasswordResetEmailMessage(
    string ToEmail,
    string RecipientName,
    string ResetUrl,
    int ExpirationMinutes);

public interface IEmailSender
{
    Task SendPasswordResetEmailAsync(PasswordResetEmailMessage message, CancellationToken cancellationToken = default);
}

public interface IPasswordResetLinkBuilder
{
    int TokenExpirationMinutes { get; }
    string BuildResetUrl(string rawToken);
}
