using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Communications;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Media;

public sealed partial class YtDlpExternalMediaDownloader(
    IHttpClientFactory httpClientFactory,
    IOptions<MediaProcessingOptions> options,
    ILogger<YtDlpExternalMediaDownloader> logger) : IExternalMediaDownloader
{
    private readonly MediaProcessingOptions _options = options.Value;

    [GeneratedRegex(@"\[download\]\s+(\d+(?:\.\d+)?)%", RegexOptions.Compiled)]
    private static partial Regex ProgressRegex();

    public async Task<ExternalMediaMetadata> InspectAsync(Uri sourceUrl, CancellationToken cancellationToken = default)
    {
        ExternalMediaDownloadOptions.ValidateSafeExternalUri(sourceUrl);
        var platform = ExternalMediaDownloadOptions.DetectPlatform(sourceUrl);

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromSeconds(30));

        var args = new List<string>
        {
            "--dump-single-json",
            "--no-playlist",
            "--no-warnings",
            "--skip-download",
            sourceUrl.ToString()
        };

        var (stdout, stderr, exitCode) = await RunYtDlpCaptureAsync(args, timeoutCts.Token);
        if (exitCode != 0 || string.IsNullOrWhiteSpace(stdout))
        {
            throw new InvalidOperationException(FormatFriendlyError(stderr, platform));
        }

        using var doc = JsonDocument.Parse(stdout);
        var root = doc.RootElement;

        var title = ReadString(root, "title")
            ?? ReadString(root, "fulltitle")
            ?? $"{platform} Video";

        var channelName = ReadString(root, "channel")
            ?? ReadString(root, "uploader")
            ?? ReadString(root, "creator");

        double? durationSeconds = null;
        if (root.TryGetProperty("duration", out var durProp) && durProp.ValueKind == JsonValueKind.Number && durProp.TryGetDouble(out var parsedDuration) && double.IsFinite(parsedDuration))
        {
            durationSeconds = parsedDuration;
        }

        var thumbnailUrl = ReadString(root, "thumbnail");
        var heights = ExtractAvailableHeights(root);
        var suggestedName = SanitizeSuggestedFileName(title, ".mp4");

        return new ExternalMediaMetadata(
            platform,
            title.Trim(),
            channelName?.Trim(),
            durationSeconds,
            thumbnailUrl,
            suggestedName,
            heights);
    }

    public async Task<ExternalMediaDownloadResult> DownloadAsync(
        ExternalMediaDownloadCommand command,
        Func<int, Task> onProgress,
        CancellationToken cancellationToken = default)
    {
        ExternalMediaDownloadOptions.ValidateSafeExternalUri(command.SourceUrl);

        if (command.Platform == ExternalMediaPlatform.Direct)
        {
            return await DownloadDirectHttpAsync(command, onProgress, cancellationToken);
        }

        return await DownloadWithYtDlpAsync(command, onProgress, cancellationToken);
    }

    private async Task<ExternalMediaDownloadResult> DownloadWithYtDlpAsync(
        ExternalMediaDownloadCommand command,
        Func<int, Task> onProgress,
        CancellationToken cancellationToken)
    {
        var timeoutMinutes = Math.Clamp(_options.DownloadTimeoutMinutes, 2, 60);
        var maxSizeMb = Math.Clamp(_options.MaxDownloadFileSizeMb, 50, 4096);

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromMinutes(timeoutMinutes));

        var outputTemplate = Path.Combine(command.WorkDirectory, "downloaded.%(ext)s");
        var args = new List<string>
        {
            "--no-playlist",
            "--newline",
            "--no-warnings",
            "--restrict-filenames",
            "--max-filesize", $"{maxSizeMb}M",
            "-o", outputTemplate
        };

        var ffmpegLocation = ResolveFfmpegLocation();
        if (!string.IsNullOrWhiteSpace(ffmpegLocation))
        {
            args.AddRange(["--ffmpeg-location", ffmpegLocation]);
        }

        switch (command.Mode)
        {
            case ExternalDownloadMode.AudioMp3:
                args.AddRange(["-f", "bestaudio/best", "-x", "--audio-format", "mp3", "--audio-quality", "0"]);
                break;

            case ExternalDownloadMode.AudioM4a:
                args.AddRange(["-f", "bestaudio[ext=m4a]/bestaudio/best", "-x", "--audio-format", "m4a", "--audio-quality", "0"]);
                break;

            default:
                args.AddRange([
                    "-f", BuildVideoFormatSelector(command.Quality),
                    "--merge-output-format", "mp4",
                    "--postprocessor-args", "Merger:-movflags +faststart"
                ]);
                break;
        }

        args.Add(command.SourceUrl.ToString());

        await onProgress(10);

        var lastReportedProgress = 10;
        var stderrLines = new List<string>(32);

        var startInfo = CreateYtDlpStartInfo(args);
        using var process = StartYtDlpProcess(startInfo);

        var stdoutTask = Task.Run(async () =>
        {
            while (await process.StandardOutput.ReadLineAsync(timeoutCts.Token) is { } line)
            {
                var match = ProgressRegex().Match(line);
                if (match.Success && double.TryParse(match.Groups[1].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out var pct))
                {
                    var mapped = 10 + (int)Math.Round(Math.Clamp(pct, 0, 100) * 0.78);
                    if (mapped >= lastReportedProgress + 5)
                    {
                        lastReportedProgress = mapped;
                        await onProgress(mapped);
                    }
                }
            }
        }, timeoutCts.Token);

        var stderrTask = Task.Run(async () =>
        {
            while (await process.StandardError.ReadLineAsync(timeoutCts.Token) is { } line)
            {
                if (!string.IsNullOrWhiteSpace(line) && stderrLines.Count < 40)
                {
                    stderrLines.Add(line.Trim());
                }
            }
        }, timeoutCts.Token);

        await process.WaitForExitAsync(timeoutCts.Token);
        await Task.WhenAll(stdoutTask, stderrTask);

        if (process.ExitCode != 0)
        {
            var errText = string.Join(" | ", stderrLines);
            logger.LogWarning(
                "yt-dlp exited with code {ExitCode} for {Platform} URL {Url}: {Error}",
                process.ExitCode,
                command.Platform,
                command.SourceUrl,
                errText);

            throw new InvalidOperationException(FormatFriendlyError(errText, command.Platform));
        }

        await onProgress(92);

        var downloadedFile = FindDownloadedFile(command.WorkDirectory)
            ?? throw new InvalidOperationException("La descarga finalizó sin generar un archivo de salida válido.");

        var (contentType, assetType, expectedExt) = command.Mode switch
        {
            ExternalDownloadMode.AudioMp3 => ("audio/mpeg", MediaAssetType.Audio, ".mp3"),
            ExternalDownloadMode.AudioM4a => ("audio/mp4", MediaAssetType.Audio, ".m4a"),
            _ => ("video/mp4", MediaAssetType.Video, ".mp4")
        };

        var resolvedFileName = EnsureExtension(command.OutputFileName, expectedExt);

        return new ExternalMediaDownloadResult(
            downloadedFile,
            resolvedFileName,
            contentType,
            assetType,
            DurationSeconds: null);
    }

    private async Task<ExternalMediaDownloadResult> DownloadDirectHttpAsync(
        ExternalMediaDownloadCommand command,
        Func<int, Task> onProgress,
        CancellationToken cancellationToken)
    {
        var safeName = Path.GetFileName(command.OutputFileName);
        if (string.IsNullOrWhiteSpace(safeName))
        {
            safeName = "downloaded-asset.mp4";
        }

        var outputPath = Path.Combine(command.WorkDirectory, safeName);
        var httpClient = httpClientFactory.CreateClient("ExternalMediaDownload");

        using var response = await httpClient.GetAsync(command.SourceUrl, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        response.EnsureSuccessStatusCode();

        var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
        await using (var sourceStream = await response.Content.ReadAsStreamAsync(cancellationToken))
        await using (var destinationStream = File.Create(outputPath))
        {
            await sourceStream.CopyToAsync(destinationStream, cancellationToken);
        }

        await onProgress(80);

        var assetType = contentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase) ? MediaAssetType.Video
            : contentType.StartsWith("audio/", StringComparison.OrdinalIgnoreCase) ? MediaAssetType.Audio
            : contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ? MediaAssetType.Image
            : MediaAssetType.Document;

        return new ExternalMediaDownloadResult(
            outputPath,
            safeName,
            contentType,
            assetType,
            DurationSeconds: null);
    }

    private ProcessStartInfo CreateYtDlpStartInfo(IReadOnlyList<string> args)
    {
        var startInfo = new ProcessStartInfo
        {
            FileName = string.IsNullOrWhiteSpace(_options.YtDlpPath) ? "yt-dlp" : _options.YtDlpPath,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };

        foreach (var arg in args)
        {
            startInfo.ArgumentList.Add(arg);
        }

        return startInfo;
    }

    private Process StartYtDlpProcess(ProcessStartInfo startInfo)
    {
        try
        {
            return Process.Start(startInfo)
                ?? throw new InvalidOperationException($"No se pudo iniciar yt-dlp en '{startInfo.FileName}'.");
        }
        catch (Win32Exception ex)
        {
            logger.LogError(ex, "yt-dlp executable not found at '{YtDlpPath}'.", startInfo.FileName);
            throw new InvalidOperationException(
                "El motor de descargas (yt-dlp) no está instalado o no se encuentra en el servidor.");
        }
    }

    private async Task<(string Stdout, string Stderr, int ExitCode)> RunYtDlpCaptureAsync(
        IReadOnlyList<string> args,
        CancellationToken cancellationToken)
    {
        var startInfo = CreateYtDlpStartInfo(args);
        using var process = StartYtDlpProcess(startInfo);

        var stdoutTask = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var stderrTask = process.StandardError.ReadToEndAsync(cancellationToken);

        await process.WaitForExitAsync(cancellationToken);
        var stdout = await stdoutTask;
        var stderr = await stderrTask;

        return (stdout, stderr, process.ExitCode);
    }

    private string? ResolveFfmpegLocation()
    {
        if (string.IsNullOrWhiteSpace(_options.FfmpegPath))
        {
            return null;
        }

        if (Path.IsPathRooted(_options.FfmpegPath))
        {
            return Path.GetDirectoryName(_options.FfmpegPath);
        }

        return null;
    }

    private static string BuildVideoFormatSelector(VideoQualityPreset quality) => quality switch
    {
        VideoQualityPreset.P480 => "bv*[height<=480][ext=mp4]+ba[ext=m4a]/b[height<=480][ext=mp4]/bv*[height<=480]+ba/b[height<=480]/best",
        VideoQualityPreset.P720 => "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b[height<=720]/best",
        VideoQualityPreset.P1080 => "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/bv*[height<=1080]+ba/b[height<=1080]/best",
        _ => "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/best"
    };

    private static string? FindDownloadedFile(string workDirectory)
    {
        return Directory.EnumerateFiles(workDirectory, "downloaded.*")
            .Where(path => !path.EndsWith(".part", StringComparison.OrdinalIgnoreCase)
                && !path.EndsWith(".ytdl", StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(path => new FileInfo(path).Length)
            .FirstOrDefault();
    }

    private static IReadOnlyList<int> ExtractAvailableHeights(JsonElement root)
    {
        var heights = new HashSet<int>();
        if (root.TryGetProperty("formats", out var formats) && formats.ValueKind == JsonValueKind.Array)
        {
            foreach (var format in formats.EnumerateArray())
            {
                if (format.TryGetProperty("height", out var heightProp)
                    && heightProp.ValueKind == JsonValueKind.Number
                    && heightProp.TryGetInt32(out var height)
                    && height is >= 360 and <= 2160)
                {
                    heights.Add(height);
                }
            }
        }

        return heights.OrderByDescending(h => h).ToArray();
    }

    private static string? ReadString(JsonElement root, string propertyName)
    {
        if (!root.TryGetProperty(propertyName, out var prop) || prop.ValueKind != JsonValueKind.String)
        {
            return null;
        }

        var value = prop.GetString();
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }

    private static string SanitizeSuggestedFileName(string title, string extension)
    {
        var invalidChars = Path.GetInvalidFileNameChars();
        var cleaned = new string(title.Where(c => !invalidChars.Contains(c)).ToArray()).Trim();
        if (string.IsNullOrWhiteSpace(cleaned))
        {
            cleaned = $"video-{DateTime.UtcNow:yyyyMMdd-HHmm}";
        }

        if (cleaned.Length > 100)
        {
            cleaned = cleaned[..100].Trim();
        }

        return $"{cleaned}{extension}";
    }

    private static string EnsureExtension(string fileName, string extension)
    {
        var baseName = Path.GetFileNameWithoutExtension(fileName);
        if (string.IsNullOrWhiteSpace(baseName))
        {
            baseName = $"media-{DateTime.UtcNow:yyyyMMdd-HHmmss}";
        }

        return $"{baseName}{extension}";
    }

    private static string FormatFriendlyError(string? stderr, ExternalMediaPlatform platform)
    {
        if (string.IsNullOrWhiteSpace(stderr))
        {
            return $"No se pudo procesar el enlace de {platform}. Verifica que el video sea público y esté disponible.";
        }

        var lower = stderr.ToLowerInvariant();
        if (lower.Contains("private video") || lower.Contains("login required") || lower.Contains("members-only"))
        {
            return $"El video de {platform} es privado o requiere inicio de sesión. Solo se pueden descargar videos públicos.";
        }

        if (lower.Contains("video unavailable") || lower.Contains("not available") || lower.Contains("does not exist"))
        {
            return $"El video de {platform} no está disponible o el enlace es incorrecto.";
        }

        if (lower.Contains("file is larger than max-filesize"))
        {
            return "El video supera el tamaño máximo permitido para descarga temporal. Prueba seleccionar una calidad menor (720p o 480p).";
        }

        var snippet = stderr.Length > 260 ? stderr[..260] : stderr;
        return $"No se pudo descargar el contenido de {platform}: {snippet}";
    }
}
