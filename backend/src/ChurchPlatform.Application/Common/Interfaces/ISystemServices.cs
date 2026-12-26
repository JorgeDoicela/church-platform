namespace ChurchPlatform.Application.Common.Interfaces;

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    Task ExecuteInTransactionAsync(Func<CancellationToken, Task> operation, CancellationToken cancellationToken = default);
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
