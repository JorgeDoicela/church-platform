using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Infrastructure.Media;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Storage;

public sealed class PublicMediaOptions
{
    public const string SectionName = "PublicMedia";

    public string RootPath { get; init; } = "../../../frontend/public/images/uploads";
    public string BaseUrlPath { get; init; } = "/images/uploads";
    public long MaxUploadBytes { get; init; } = 10 * 1024 * 1024;
    public int MaxWidthPx { get; init; } = 1600;
    public int WebpQuality { get; init; } = 82;
}

public sealed partial class PublicWebpImageStorageService(
    IOptions<PublicMediaOptions> publicMediaOptions,
    IOptions<MediaProcessingOptions> mediaProcessingOptions,
    IDateTimeProvider dateTimeProvider,
    ILogger<PublicWebpImageStorageService> logger) : IPublicImageStorageService
{
    private static readonly HashSet<string> AllowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "sermons",
        "series",
        "events",
        "ministries"
    };

    private readonly PublicMediaOptions _options = publicMediaOptions.Value;
    private readonly MediaProcessingOptions _mediaOptions = mediaProcessingOptions.Value;

    public async Task<Result<StoredPublicImage>> SaveAsWebpAsync(
        Stream sourceStream,
        string originalFileName,
        string category,
        string? preferredSlug = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedCategory = category.Trim().ToLowerInvariant();
        if (!AllowedCategories.Contains(normalizedCategory))
        {
            return Error.Validation(
                "PublicImage.InvalidCategory",
                "La categoría de imagen no está permitida.");
        }

        if (sourceStream is null)
        {
            return Error.Validation("PublicImage.EmptyFile", "Debes adjuntar un archivo de imagen.");
        }

        using var buffer = new MemoryStream();
        await sourceStream.CopyToAsync(buffer, cancellationToken);

        if (buffer.Length == 0)
        {
            return Error.Validation("PublicImage.EmptyFile", "El archivo de imagen está vacío.");
        }

        if (buffer.Length > _options.MaxUploadBytes)
        {
            var maxMb = Math.Round(_options.MaxUploadBytes / (1024.0 * 1024.0), 1);
            return Error.Validation(
                "PublicImage.FileTooLarge",
                $"La imagen supera el tamaño máximo permitido de {maxMb} MB.");
        }

        var detectedExt = DetectImageExtension(buffer.ToArray());
        if (detectedExt is null)
        {
            return Error.Validation(
                "PublicImage.UnsupportedFormat",
                "Solo se admiten imágenes válidas en formato PNG, JPG, WebP o GIF.");
        }

        var now = dateTimeProvider.UtcNow;
        var year = now.ToString("yyyy", CultureInfo.InvariantCulture);
        var month = now.ToString("MM", CultureInfo.InvariantCulture);

        var slugBase = BuildSafeSlug(
            !string.IsNullOrWhiteSpace(preferredSlug)
                ? preferredSlug
                : Path.GetFileNameWithoutExtension(originalFileName));

        var shortId = Guid.NewGuid().ToString("N")[..8];
        var finalFileName = $"{slugBase}-{shortId}.webp";

        var rootDir = Path.GetFullPath(_options.RootPath);
        var targetDir = Path.Combine(rootDir, normalizedCategory, year, month);
        Directory.CreateDirectory(targetDir);

        var finalPath = Path.Combine(targetDir, finalFileName);
        var workDir = Path.GetFullPath(_mediaOptions.TempDirectory);
        Directory.CreateDirectory(workDir);

        var tempInputPath = Path.Combine(workDir, $"img-in-{Guid.NewGuid():N}{detectedExt}");
        var tempOutputPath = Path.Combine(workDir, $"img-out-{Guid.NewGuid():N}.webp");

        try
        {
            await File.WriteAllBytesAsync(tempInputPath, buffer.ToArray(), cancellationToken);

            var ffmpegError = await ConvertToWebpWithFfmpegAsync(tempInputPath, tempOutputPath, cancellationToken);
            if (ffmpegError is not null)
            {
                return ffmpegError;
            }

            if (!File.Exists(tempOutputPath))
            {
                return Error.Failure("PublicImage.ConversionFailed", "No se generó el archivo WebP optimizado.");
            }

            File.Move(tempOutputPath, finalPath, overwrite: true);

            var outputInfo = new FileInfo(finalPath);
            var baseUrl = _options.BaseUrlPath.TrimEnd('/');
            var relativeUrl = $"{baseUrl}/{normalizedCategory}/{year}/{month}/{finalFileName}";

            logger.LogInformation(
                "Public image converted to WebP: {RelativeUrl} ({OriginalBytes} B -> {WebpBytes} B)",
                relativeUrl,
                buffer.Length,
                outputInfo.Length);

            return new StoredPublicImage(relativeUrl, finalFileName, outputInfo.Length, "image/webp");
        }
        finally
        {
            TryDeleteFile(tempInputPath);
            TryDeleteFile(tempOutputPath);
        }
    }

    private async Task<Error?> ConvertToWebpWithFfmpegAsync(
        string inputPath,
        string outputPath,
        CancellationToken cancellationToken)
    {
        var maxWidth = Math.Clamp(_options.MaxWidthPx, 320, 3840);
        var quality = Math.Clamp(_options.WebpQuality, 50, 95);

        using var process = new Process
        {
            StartInfo = new ProcessStartInfo
            {
                FileName = _mediaOptions.FfmpegPath,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            }
        };

        process.StartInfo.ArgumentList.Add("-y");
        process.StartInfo.ArgumentList.Add("-i");
        process.StartInfo.ArgumentList.Add(inputPath);
        process.StartInfo.ArgumentList.Add("-frames:v");
        process.StartInfo.ArgumentList.Add("1");
        process.StartInfo.ArgumentList.Add("-vf");
        process.StartInfo.ArgumentList.Add($"scale='min({maxWidth},iw)':-2");
        process.StartInfo.ArgumentList.Add("-c:v");
        process.StartInfo.ArgumentList.Add("libwebp");
        process.StartInfo.ArgumentList.Add("-quality");
        process.StartInfo.ArgumentList.Add(quality.ToString(CultureInfo.InvariantCulture));
        process.StartInfo.ArgumentList.Add("-compression_level");
        process.StartInfo.ArgumentList.Add("6");
        process.StartInfo.ArgumentList.Add(outputPath);

        try
        {
            if (!process.Start())
            {
                return Error.Failure("PublicImage.FfmpegStartFailed", "No se pudo iniciar FFmpeg para convertir la imagen.");
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to start FFmpeg at '{FfmpegPath}'.", _mediaOptions.FfmpegPath);
            return Error.Failure("PublicImage.FfmpegUnavailable", "FFmpeg no está disponible en el servidor para convertir imágenes a WebP.");
        }

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromSeconds(30));

        var stderrTask = process.StandardError.ReadToEndAsync(timeoutCts.Token);

        try
        {
            await process.WaitForExitAsync(timeoutCts.Token);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            TryKill(process);
            return Error.Failure("PublicImage.ConversionTimeout", "La conversión de imagen a WebP superó el tiempo máximo permitido.");
        }

        var stderr = await stderrTask;
        if (process.ExitCode != 0)
        {
            logger.LogWarning("FFmpeg WebP conversion exited with code {ExitCode}: {Stderr}", process.ExitCode, stderr);
            return Error.Validation("PublicImage.InvalidImageData", "El archivo no pudo procesarse como una imagen válida.");
        }

        return null;
    }

    private static string? DetectImageExtension(ReadOnlySpan<byte> bytes)
    {
        if (bytes.Length < 12)
        {
            return null;
        }

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47)
        {
            return ".png";
        }

        // JPEG: FF D8 FF
        if (bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
        {
            return ".jpg";
        }

        // WebP: RIFF....WEBP
        if (bytes[0] == 0x52 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x46
            && bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50)
        {
            return ".webp";
        }

        // GIF: GIF87a / GIF89a
        if (bytes[0] == 0x47 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x38)
        {
            return ".gif";
        }

        return null;
    }

    private static string BuildSafeSlug(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return "imagen";
        }

        var normalized = input.Trim().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);

        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                builder.Append(char.ToLowerInvariant(ch));
            }
        }

        var ascii = builder.ToString().Normalize(NormalizationForm.FormC);
        var hyphenated = SeparatorRegex().Replace(ascii, "-");
        var cleaned = InvalidSlugCharsRegex().Replace(hyphenated, string.Empty);
        var collapsed = MultiHyphenRegex().Replace(cleaned, "-").Trim('-');

        if (string.IsNullOrWhiteSpace(collapsed))
        {
            return "imagen";
        }

        return collapsed.Length > 72 ? collapsed[..72].TrimEnd('-') : collapsed;
    }

    private static void TryDeleteFile(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch
        {
            // Best-effort temp cleanup
        }
    }

    private static void TryKill(Process process)
    {
        try
        {
            if (!process.HasExited)
            {
                process.Kill(entireProcessTree: true);
            }
        }
        catch
        {
            // Ignore kill errors on exited process
        }
    }

    [GeneratedRegex(@"[\s_]+", RegexOptions.Compiled)]
    private static partial Regex SeparatorRegex();

    [GeneratedRegex(@"[^a-z0-9-]", RegexOptions.Compiled)]
    private static partial Regex InvalidSlugCharsRegex();

    [GeneratedRegex(@"-{2,}", RegexOptions.Compiled)]
    private static partial Regex MultiHyphenRegex();
}
