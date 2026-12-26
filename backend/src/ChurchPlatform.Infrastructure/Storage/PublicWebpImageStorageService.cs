using System.Buffers.Binary;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Common;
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
    public string CwebpPath { get; init; } = "cwebp";
}

public sealed partial class PublicWebpImageStorageService(
    IOptions<PublicMediaOptions> publicMediaOptions,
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

        var rootDir = Path.GetFullPath(_options.RootPath);
        var workDir = Path.Combine(rootDir, ".tmp");
        Directory.CreateDirectory(workDir);

        var tempRawPath = Path.Combine(workDir, $"img-in-{Guid.NewGuid():N}.bin");
        var tempOutputPath = Path.Combine(workDir, $"img-out-{Guid.NewGuid():N}.webp");

        long totalBytesRead = 0;
        var headerBytes = new byte[16];
        var headerFilled = 0;

        try
        {
            await using (var tempFileStream = new FileStream(
                tempRawPath,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None,
                bufferSize: 81920,
                useAsync: true))
            {
                var copyBuffer = new byte[81920];
                int bytesRead;
                while ((bytesRead = await sourceStream.ReadAsync(copyBuffer.AsMemory(0, copyBuffer.Length), cancellationToken)) > 0)
                {
                    totalBytesRead += bytesRead;
                    if (totalBytesRead > _options.MaxUploadBytes)
                    {
                        var maxMb = Math.Round(_options.MaxUploadBytes / (1024.0 * 1024.0), 1);
                        return Error.Validation(
                            "PublicImage.FileTooLarge",
                            $"La imagen supera el tamaño máximo permitido de {maxMb} MB.");
                    }

                    if (headerFilled < headerBytes.Length)
                    {
                        var toCopy = Math.Min(bytesRead, headerBytes.Length - headerFilled);
                        Buffer.BlockCopy(copyBuffer, 0, headerBytes, headerFilled, toCopy);
                        headerFilled += toCopy;
                    }

                    await tempFileStream.WriteAsync(copyBuffer.AsMemory(0, bytesRead), cancellationToken);
                }
            }

            if (totalBytesRead == 0)
            {
                return Error.Validation("PublicImage.EmptyFile", "El archivo de imagen está vacío.");
            }

            var detectedExt = DetectImageExtension(headerBytes.AsSpan(0, headerFilled));
            if (detectedExt is null)
            {
                return Error.Validation(
                    "PublicImage.UnsupportedFormat",
                    "Solo se admiten imágenes válidas en formato PNG, JPG o WebP.");
            }

            var tempInputPath = Path.ChangeExtension(tempRawPath, detectedExt);
            File.Move(tempRawPath, tempInputPath, overwrite: true);
            tempRawPath = tempInputPath;

            var now = dateTimeProvider.UtcNow;
            var year = now.ToString("yyyy", CultureInfo.InvariantCulture);
            var month = now.ToString("MM", CultureInfo.InvariantCulture);

            var slugBase = BuildSafeSlug(
                !string.IsNullOrWhiteSpace(preferredSlug)
                    ? preferredSlug
                    : Path.GetFileNameWithoutExtension(originalFileName));

            var shortId = Guid.NewGuid().ToString("N")[..8];
            var finalFileName = $"{slugBase}-{shortId}.webp";

            var targetDir = Path.Combine(rootDir, normalizedCategory, year, month);
            Directory.CreateDirectory(targetDir);

            var finalPath = Path.Combine(targetDir, finalFileName);

            var sourceWidth = TryReadImageWidth(tempInputPath, detectedExt);
            var convertError = await ConvertToWebpWithCwebpAsync(tempInputPath, tempOutputPath, sourceWidth, cancellationToken);
            if (convertError is not null)
            {
                return convertError;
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
                totalBytesRead,
                outputInfo.Length);

            return new StoredPublicImage(relativeUrl, finalFileName, outputInfo.Length, "image/webp");
        }
        finally
        {
            TryDeleteFile(tempRawPath);
            TryDeleteFile(tempOutputPath);
        }
    }

    private async Task<Error?> ConvertToWebpWithCwebpAsync(
        string inputPath,
        string outputPath,
        int? sourceWidth,
        CancellationToken cancellationToken)
    {
        var maxWidth = Math.Clamp(_options.MaxWidthPx, 320, 3840);
        var quality = Math.Clamp(_options.WebpQuality, 50, 95);

        using var process = new Process
        {
            StartInfo = new ProcessStartInfo
            {
                FileName = _options.CwebpPath,
                RedirectStandardOutput = false,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            }
        };

        process.StartInfo.ArgumentList.Add("-q");
        process.StartInfo.ArgumentList.Add(quality.ToString(CultureInfo.InvariantCulture));
        process.StartInfo.ArgumentList.Add("-m");
        process.StartInfo.ArgumentList.Add("6");
        process.StartInfo.ArgumentList.Add("-mt");
        process.StartInfo.ArgumentList.Add("-quiet");

        if (sourceWidth.HasValue && sourceWidth.Value > maxWidth)
        {
            process.StartInfo.ArgumentList.Add("-resize");
            process.StartInfo.ArgumentList.Add(maxWidth.ToString(CultureInfo.InvariantCulture));
            process.StartInfo.ArgumentList.Add("0");
        }

        process.StartInfo.ArgumentList.Add(inputPath);
        process.StartInfo.ArgumentList.Add("-o");
        process.StartInfo.ArgumentList.Add(outputPath);

        try
        {
            if (!process.Start())
            {
                return Error.Failure("PublicImage.EncoderStartFailed", "No se pudo iniciar cwebp para convertir la imagen.");
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to start cwebp at '{CwebpPath}'.", _options.CwebpPath);
            return Error.Failure("PublicImage.EncoderUnavailable", "cwebp no está disponible en el servidor para convertir imágenes a WebP.");
        }

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromSeconds(30));

        var stderrTask = process.StandardError.ReadToEndAsync(timeoutCts.Token);
        string stderr;

        try
        {
            await process.WaitForExitAsync(timeoutCts.Token);
            stderr = await stderrTask;
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            TryKill(process);
            await ObserveSilentlyAsync(stderrTask);
            return Error.Failure("PublicImage.ConversionTimeout", "La conversión de imagen a WebP superó el tiempo máximo permitido.");
        }
        catch (OperationCanceledException)
        {
            TryKill(process);
            await ObserveSilentlyAsync(stderrTask);
            throw;
        }

        if (process.ExitCode != 0)
        {
            logger.LogWarning("cwebp conversion exited with code {ExitCode}: {Stderr}", process.ExitCode, stderr);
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

        return null;
    }

    private static int? TryReadImageWidth(string path, string extension)
    {
        try
        {
            using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
            return extension switch
            {
                ".png" => TryReadPngWidth(stream),
                ".webp" => TryReadWebpWidth(stream),
                ".jpg" => TryReadJpegWidth(stream),
                _ => null
            };
        }
        catch
        {
            return null;
        }
    }

    private static int? TryReadPngWidth(Stream stream)
    {
        Span<byte> header = stackalloc byte[24];
        if (stream.Read(header) < 24)
        {
            return null;
        }

        var width = BinaryPrimitives.ReadUInt32BigEndian(header[16..20]);
        return width is > 0 and <= 65535 ? (int)width : null;
    }

    private static int? TryReadWebpWidth(Stream stream)
    {
        Span<byte> header = stackalloc byte[30];
        var read = stream.Read(header);
        if (read < 30)
        {
            return null;
        }

        var chunk = header[12..16];
        if (chunk.SequenceEqual("VP8 "u8))
        {
            var width = BinaryPrimitives.ReadUInt16LittleEndian(header[26..28]) & 0x3FFF;
            return width > 0 ? width : null;
        }

        if (chunk.SequenceEqual("VP8L"u8) && header[20] == 0x2F)
        {
            var bits = BinaryPrimitives.ReadUInt32LittleEndian(header[21..25]);
            var width = (int)((bits & 0x3FFF) + 1);
            return width > 0 ? width : null;
        }

        if (chunk.SequenceEqual("VP8X"u8))
        {
            var width = (header[24] | (header[25] << 8) | (header[26] << 16)) + 1;
            return width > 0 ? width : null;
        }

        return null;
    }

    private static int? TryReadJpegWidth(Stream stream)
    {
        if (stream.ReadByte() != 0xFF || stream.ReadByte() != 0xD8)
        {
            return null;
        }

        Span<byte> buf = stackalloc byte[8];
        while (stream.Position < stream.Length)
        {
            int b = stream.ReadByte();
            if (b != 0xFF)
            {
                continue;
            }

            int marker;
            do
            {
                marker = stream.ReadByte();
            } while (marker == 0xFF);

            if (marker == -1 || marker == 0xD9 || marker == 0xDA)
            {
                break;
            }

            if (marker is 0x01 or (>= 0xD0 and <= 0xD7))
            {
                continue;
            }

            if (stream.Read(buf[..2]) < 2)
            {
                break;
            }

            var segmentLength = BinaryPrimitives.ReadUInt16BigEndian(buf[..2]);
            if (segmentLength < 2)
            {
                break;
            }

            var isSof = marker is (>= 0xC0 and <= 0xC3) or (>= 0xC5 and <= 0xC7) or (>= 0xC9 and <= 0xCB) or (>= 0xCD and <= 0xCF);
            if (isSof)
            {
                if (stream.Read(buf[..5]) < 5)
                {
                    break;
                }

                var width = BinaryPrimitives.ReadUInt16BigEndian(buf[3..5]);
                return width > 0 ? width : null;
            }

            stream.Seek(segmentLength - 2, SeekOrigin.Current);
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

    private void TryDeleteFile(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Failed to delete temporary image file {TempPath}.", path);
        }
    }

    private static async Task ObserveSilentlyAsync(Task task)
    {
        try
        {
            await task;
        }
        catch
        {
            // Expected cancellation/IO error after terminating FFmpeg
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
