using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Storage;

public sealed class StorageOptions
{
    public const string SectionName = "Storage";
    public string RootPath { get; init; } = "./media-temp/storage";
    public int RetentionHours { get; init; } = 24;
}

public sealed class LocalEphemeralFileStorageService : IFileStorageService
{
    private readonly string _rootFullPath;

    public LocalEphemeralFileStorageService(IOptions<StorageOptions> options)
    {
        _rootFullPath = Path.GetFullPath(options.Value.RootPath);
        Directory.CreateDirectory(_rootFullPath);
    }

    public async Task SaveStreamAsync(Stream content, string storageKey, CancellationToken cancellationToken = default)
    {
        var fullPath = ResolveSafePath(storageKey);
        var directory = Path.GetDirectoryName(fullPath);
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }

        await using var fileStream = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None, 81_920, useAsync: true);
        await content.CopyToAsync(fileStream, cancellationToken);
    }

    public Task<Stream?> OpenReadStreamAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        var fullPath = ResolveSafePath(storageKey);
        if (!File.Exists(fullPath))
        {
            return Task.FromResult<Stream?>(null);
        }

        Stream stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.Read, 81_920, useAsync: true);
        return Task.FromResult<Stream?>(stream);
    }

    public async Task DownloadToFileAsync(string storageKey, string destinationPath, CancellationToken cancellationToken = default)
    {
        var sourcePath = ResolveSafePath(storageKey);
        if (!File.Exists(sourcePath))
        {
            throw new FileNotFoundException("Temporary media asset was not found on local storage.", sourcePath);
        }

        await using var source = new FileStream(sourcePath, FileMode.Open, FileAccess.Read, FileShare.Read, 81_920, useAsync: true);
        await using var destination = new FileStream(destinationPath, FileMode.Create, FileAccess.Write, FileShare.None, 81_920, useAsync: true);
        await source.CopyToAsync(destination, cancellationToken);
    }

    public async Task UploadFromFileAsync(string sourcePath, string storageKey, string contentType, CancellationToken cancellationToken = default)
    {
        await using var source = new FileStream(sourcePath, FileMode.Open, FileAccess.Read, FileShare.Read, 81_920, useAsync: true);
        await SaveStreamAsync(source, storageKey, cancellationToken);
    }

    public Task DeleteAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        var fullPath = ResolveSafePath(storageKey);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }

        return Task.CompletedTask;
    }

    public Task<int> DeleteExpiredFilesAsync(TimeSpan maxAge, CancellationToken cancellationToken = default)
    {
        if (!Directory.Exists(_rootFullPath))
        {
            return Task.FromResult(0);
        }

        var cutoffUtc = DateTime.UtcNow.Subtract(maxAge);
        var deletedCount = 0;

        foreach (var file in Directory.EnumerateFiles(_rootFullPath, "*", SearchOption.AllDirectories))
        {
            cancellationToken.ThrowIfCancellationRequested();

            var lastWriteUtc = File.GetLastWriteTimeUtc(file);
            if (lastWriteUtc < cutoffUtc)
            {
                File.Delete(file);
                deletedCount++;
            }
        }

        return Task.FromResult(deletedCount);
    }

    private string ResolveSafePath(string storageKey)
    {
        var sanitized = storageKey.Replace('\\', '/').TrimStart('/');
        var combined = Path.GetFullPath(Path.Combine(_rootFullPath, sanitized));

        if (!combined.StartsWith(_rootFullPath + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid storage key outside root storage boundary.");
        }

        return combined;
    }
}

public sealed class EphemeralStorageCleanupService(
    IFileStorageService fileStorageService,
    IOptions<StorageOptions> options,
    ILogger<EphemeralStorageCleanupService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            var retentionHours = Math.Max(1, options.Value.RetentionHours);
            var deleted = await fileStorageService.DeleteExpiredFilesAsync(TimeSpan.FromHours(retentionHours), stoppingToken);
            if (deleted > 0)
            {
                logger.LogInformation("Ephemeral storage cleanup removed {DeletedCount} expired files older than {RetentionHours}h.", deleted, retentionHours);
            }
        }
    }
}
