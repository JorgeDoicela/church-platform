using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Common.Interfaces;

public sealed record StoredPublicImage(
    string RelativeUrl,
    string FileName,
    long SizeBytes,
    string ContentType);

public interface IPublicImageStorageService
{
    Task<Result<StoredPublicImage>> SaveAsWebpAsync(
        Stream sourceStream,
        string originalFileName,
        string category,
        string? preferredSlug = null,
        CancellationToken cancellationToken = default);
}
