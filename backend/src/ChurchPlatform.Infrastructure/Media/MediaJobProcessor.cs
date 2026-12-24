using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Communications;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Media;

public sealed class MediaJobProcessor(
    IMediaJobRepository jobRepository,
    IMediaAssetRepository assetRepository,
    IFileStorageService fileStorageService,
    IExternalMediaDownloader externalMediaDownloader,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider,
    IOptions<MediaProcessingOptions> options,
    ILogger<MediaJobProcessor> logger)
{
    private readonly MediaProcessingOptions _options = options.Value;

    public async Task ProcessAsync(Guid mediaJobId, CancellationToken cancellationToken)
    {
        var job = await jobRepository.GetByIdAsync(mediaJobId, cancellationToken);
        if (job is null || job.Status != MediaJobStatus.Queued)
        {
            return;
        }

        var workDir = Path.Combine(Path.GetFullPath(_options.TempDirectory), job.Id.ToString("N"));
        Directory.CreateDirectory(workDir);

        try
        {
            job.StartProcessing(dateTimeProvider.UtcNow);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            var outputAsset = job.JobType switch
            {
                MediaJobType.VideoCut => await ExecuteVideoCutAsync(job, workDir, cancellationToken),
                MediaJobType.AudioAlign => await ExecuteAudioAlignAsync(job, workDir, cancellationToken),
                MediaJobType.AudioNormalize => await ExecuteAudioNormalizeAsync(job, workDir, cancellationToken),
                MediaJobType.ExternalDownload => await ExecuteExternalDownloadAsync(job, workDir, cancellationToken),
                _ => throw new NotSupportedException($"Job type '{job.JobType}' is not supported.")
            };

            await assetRepository.AddAsync(outputAsset, cancellationToken);
            job.Complete(outputAsset.Id, dateTimeProvider.UtcNow);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Media job {JobId} ({JobType}) failed.", job.Id, job.JobType);
            job.Fail(ex.Message, dateTimeProvider.UtcNow);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            throw;
        }
        finally
        {
            if (Directory.Exists(workDir))
            {
                Directory.Delete(workDir, recursive: true);
            }
        }
    }

    private async Task<MediaAsset> ExecuteVideoCutAsync(MediaJob job, string workDir, CancellationToken cancellationToken)
    {
        var source = job.SourceAsset ?? throw new InvalidOperationException("Source asset is required for VideoCut.");
        using var doc = JsonDocument.Parse(job.ParametersJson);
        var root = doc.RootElement;

        var startSeconds = root.GetProperty("startSeconds").GetDouble();
        var durationSeconds = root.GetProperty("durationSeconds").GetDouble();
        var losslessCopy = root.GetProperty("losslessCopy").GetBoolean();
        var outputFileName = root.GetProperty("outputFileName").GetString() ?? "cut-output.mp4";

        var inputPath = Path.Combine(workDir, "input" + Path.GetExtension(source.FileName));
        var outputPath = Path.Combine(workDir, Path.GetFileName(outputFileName));

        await fileStorageService.DownloadToFileAsync(source.StorageKey, inputPath, cancellationToken);
        await ReportProgressAsync(job, 35, cancellationToken);

        var args = new List<string>
        {
            "-y",
            "-ss", startSeconds.ToString(CultureInfo.InvariantCulture),
            "-i", inputPath,
            "-t", durationSeconds.ToString(CultureInfo.InvariantCulture)
        };

        if (losslessCopy)
        {
            args.AddRange(["-c", "copy"]);
        }
        else
        {
            args.AddRange(["-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac"]);
        }

        args.Add(outputPath);

        await RunFfmpegAsync(args, cancellationToken);
        await ReportProgressAsync(job, 80, cancellationToken);

        return await SaveOutputAssetAsync(job, outputPath, outputFileName, "video/mp4", MediaAssetType.Video, durationSeconds, null, cancellationToken);
    }

    private async Task<MediaAsset> ExecuteAudioAlignAsync(MediaJob job, string workDir, CancellationToken cancellationToken)
    {
        var videoSource = job.SourceAsset ?? throw new InvalidOperationException("Video asset is required for AudioAlign.");
        var audioSource = job.SecondaryAsset ?? throw new InvalidOperationException("Audio asset is required for AudioAlign.");

        using var doc = JsonDocument.Parse(job.ParametersJson);
        var root = doc.RootElement;

        var offsetMs = root.GetProperty("offsetMilliseconds").GetInt32();
        var normalize = root.GetProperty("normalizeLoudness").GetBoolean();
        var targetLufs = root.GetProperty("targetLufs").GetDouble();
        var outputFileName = root.GetProperty("outputFileName").GetString() ?? "aligned-output.mp4";

        var videoPath = Path.Combine(workDir, "video" + Path.GetExtension(videoSource.FileName));
        var audioPath = Path.Combine(workDir, "audio" + Path.GetExtension(audioSource.FileName));
        var outputPath = Path.Combine(workDir, Path.GetFileName(outputFileName));

        await fileStorageService.DownloadToFileAsync(videoSource.StorageKey, videoPath, cancellationToken);
        await fileStorageService.DownloadToFileAsync(audioSource.StorageKey, audioPath, cancellationToken);
        await ReportProgressAsync(job, 40, cancellationToken);

        var offsetSeconds = (offsetMs / 1000.0).ToString(CultureInfo.InvariantCulture);
        var args = new List<string>
        {
            "-y",
            "-i", videoPath,
            "-itsoffset", offsetSeconds,
            "-i", audioPath,
            "-map", "0:v:0",
            "-map", "1:a:0",
            "-c:v", "copy"
        };

        if (normalize)
        {
            args.AddRange(["-af", $"loudnorm=I={targetLufs.ToString(CultureInfo.InvariantCulture)}:TP=-1.5:LRA=11"]);
        }

        args.AddRange(["-c:a", "aac", "-shortest", outputPath]);

        await RunFfmpegAsync(args, cancellationToken);
        await ReportProgressAsync(job, 85, cancellationToken);

        return await SaveOutputAssetAsync(job, outputPath, outputFileName, "video/mp4", MediaAssetType.Video, videoSource.DurationSeconds, null, cancellationToken);
    }

    private async Task<MediaAsset> ExecuteAudioNormalizeAsync(MediaJob job, string workDir, CancellationToken cancellationToken)
    {
        var source = job.SourceAsset ?? throw new InvalidOperationException("Source asset is required for AudioNormalize.");

        using var doc = JsonDocument.Parse(job.ParametersJson);
        var root = doc.RootElement;

        var targetLufs = root.GetProperty("targetLufs").GetDouble();
        var truePeakDb = root.GetProperty("truePeakDb").GetDouble();
        var loudnessRange = root.GetProperty("loudnessRange").GetDouble();
        var audioBitrateKbps = root.GetProperty("audioBitrateKbps").GetInt32();
        var outputFileName = root.GetProperty("outputFileName").GetString() ?? "normalized-output.mp4";
        var batchId = root.TryGetProperty("batchId", out var batchProp) ? batchProp.GetString() : null;

        var inputPath = Path.Combine(workDir, "source" + Path.GetExtension(source.FileName));
        var outputPath = Path.Combine(workDir, Path.GetFileName(outputFileName));

        await fileStorageService.DownloadToFileAsync(source.StorageKey, inputPath, cancellationToken);
        await ReportProgressAsync(job, 15, cancellationToken);

        var iStr = targetLufs.ToString(CultureInfo.InvariantCulture);
        var tpStr = truePeakDb.ToString(CultureInfo.InvariantCulture);
        var lraStr = loudnessRange.ToString(CultureInfo.InvariantCulture);

        // Pass 1: EBU R128 loudness analysis (JSON measurement)
        var pass1Args = new List<string>
        {
            "-hide_banner",
            "-nostats",
            "-i", inputPath,
            "-vn",
            "-af", $"loudnorm=I={iStr}:TP={tpStr}:LRA={lraStr}:print_format=json",
            "-f", "null",
            "-"
        };

        var pass1Stderr = await RunFfmpegAsync(pass1Args, cancellationToken);
        await ReportProgressAsync(job, 50, cancellationToken);

        var measurement = TryParseLoudnormMeasurement(pass1Stderr);
        var loudnormFilter = measurement is not null
            ? $"loudnorm=I={iStr}:TP={tpStr}:LRA={lraStr}" +
              $":measured_I={measurement.InputI.ToString(CultureInfo.InvariantCulture)}" +
              $":measured_TP={measurement.InputTp.ToString(CultureInfo.InvariantCulture)}" +
              $":measured_LRA={measurement.InputLra.ToString(CultureInfo.InvariantCulture)}" +
              $":measured_thresh={measurement.InputThresh.ToString(CultureInfo.InvariantCulture)}" +
              $":offset={measurement.TargetOffset.ToString(CultureInfo.InvariantCulture)}" +
              ":linear=true:print_format=summary"
            : $"loudnorm=I={iStr}:TP={tpStr}:LRA={lraStr}:print_format=summary";

        // Pass 2: Linear loudness normalization preserving video stream lossless (-c:v copy)
        var pass2Args = new List<string>
        {
            "-y",
            "-hide_banner",
            "-i", inputPath
        };

        if (source.AssetType == MediaAssetType.Video)
        {
            pass2Args.AddRange(["-map", "0:v:0?", "-map", "0:a:0", "-c:v", "copy"]);
        }
        else
        {
            pass2Args.Add("-vn");
        }

        pass2Args.AddRange([
            "-af", loudnormFilter,
            "-c:a", "aac",
            "-b:a", $"{audioBitrateKbps}k",
            "-ar", "48000",
            "-movflags", "+faststart",
            outputPath
        ]);

        await RunFfmpegAsync(pass2Args, cancellationToken);
        await ReportProgressAsync(job, 85, cancellationToken);

        var outputContentType = source.AssetType == MediaAssetType.Video ? "video/mp4" : "audio/mp4";
        var extraTags = new List<string> { $"lufs:{iStr}" };
        if (!string.IsNullOrWhiteSpace(batchId))
        {
            extraTags.Add($"batch:{batchId}");
        }

        return await SaveOutputAssetAsync(
            job,
            outputPath,
            outputFileName,
            outputContentType,
            source.AssetType,
            source.DurationSeconds,
            extraTags,
            cancellationToken);
    }

    private async Task<MediaAsset> ExecuteExternalDownloadAsync(MediaJob job, string workDir, CancellationToken cancellationToken)
    {
        using var doc = JsonDocument.Parse(job.ParametersJson);
        var root = doc.RootElement;

        var sourceUrlRaw = root.GetProperty("sourceUrl").GetString() ?? throw new InvalidOperationException("SourceUrl is missing.");
        var outputFileName = root.GetProperty("outputFileName").GetString() ?? "downloaded-media.mp4";
        var sourceUri = new Uri(sourceUrlRaw, UriKind.Absolute);

        var platform = root.TryGetProperty("platform", out var platformProp)
            && Enum.TryParse<ExternalMediaPlatform>(platformProp.GetString(), ignoreCase: true, out var parsedPlatform)
            ? parsedPlatform
            : ExternalMediaDownloadOptions.DetectPlatform(sourceUri);

        var mode = root.TryGetProperty("mode", out var modeProp)
            && Enum.TryParse<ExternalDownloadMode>(modeProp.GetString(), ignoreCase: true, out var parsedMode)
            ? parsedMode
            : ExternalDownloadMode.VideoMp4;

        var quality = root.TryGetProperty("quality", out var qualityProp)
            && Enum.TryParse<VideoQualityPreset>(qualityProp.GetString(), ignoreCase: true, out var parsedQuality)
            ? parsedQuality
            : VideoQualityPreset.P1080;

        var command = new ExternalMediaDownloadCommand(
            sourceUri,
            platform,
            mode,
            quality,
            outputFileName,
            workDir);

        var downloadResult = await externalMediaDownloader.DownloadAsync(
            command,
            progress => ReportProgressAsync(job, progress, cancellationToken),
            cancellationToken);

        var extraTags = new[]
        {
            $"platform:{platform.ToString().ToLowerInvariant()}",
            $"mode:{mode.ToString().ToLowerInvariant()}"
        };

        return await SaveOutputAssetAsync(
            job,
            downloadResult.LocalFilePath,
            downloadResult.ResolvedFileName,
            downloadResult.ContentType,
            downloadResult.AssetType,
            downloadResult.DurationSeconds,
            extraTags,
            cancellationToken);
    }

    private async Task<MediaAsset> SaveOutputAssetAsync(
        MediaJob job,
        string localPath,
        string outputFileName,
        string contentType,
        MediaAssetType assetType,
        double? durationSeconds,
        IReadOnlyList<string>? extraTags,
        CancellationToken cancellationToken)
    {
        var fileInfo = new FileInfo(localPath);
        var storageKey = $"communications/{job.MinistryId:N}/outputs/{DateTime.UtcNow:yyyy/MM}/{Guid.NewGuid():N}-{Path.GetFileName(outputFileName)}";

        await fileStorageService.UploadFromFileAsync(localPath, storageKey, contentType, cancellationToken);

        var tags = new List<string> { job.JobType.ToString().ToLowerInvariant() };
        if (extraTags is not null)
        {
            tags.AddRange(extraTags);
        }

        return MediaAsset.CreateReady(
            job.MinistryId,
            job.MediaProjectId,
            outputFileName,
            storageKey,
            contentType,
            fileInfo.Length,
            durationSeconds,
            assetType,
            tags: tags.ToArray());
    }

    private async Task<string> RunFfmpegAsync(IReadOnlyList<string> arguments, CancellationToken cancellationToken)
    {
        var startInfo = new ProcessStartInfo
        {
            FileName = _options.FfmpegPath,
            RedirectStandardError = true,
            RedirectStandardOutput = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };

        foreach (var arg in arguments)
        {
            startInfo.ArgumentList.Add(arg);
        }

        using var process = Process.Start(startInfo)
            ?? throw new InvalidOperationException($"Failed to start FFmpeg process at '{_options.FfmpegPath}'.");

        var stdoutTask = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var stderrTask = process.StandardError.ReadToEndAsync(cancellationToken);

        await process.WaitForExitAsync(cancellationToken);
        await stdoutTask;
        var errorOutput = await stderrTask;

        if (process.ExitCode != 0)
        {
            throw new InvalidOperationException($"FFmpeg exited with code {process.ExitCode}: {errorOutput[..Math.Min(errorOutput.Length, 500)]}");
        }

        return errorOutput;
    }

    private static LoudnormMeasurement? TryParseLoudnormMeasurement(string stderr)
    {
        if (string.IsNullOrWhiteSpace(stderr))
        {
            return null;
        }

        var endIndex = stderr.LastIndexOf('}');
        if (endIndex < 0)
        {
            return null;
        }

        var startIndex = stderr.LastIndexOf('{', endIndex);
        while (startIndex >= 0)
        {
            var candidate = stderr[startIndex..(endIndex + 1)];
            if (candidate.Contains("\"input_i\"", StringComparison.Ordinal))
            {
                try
                {
                    using var doc = JsonDocument.Parse(candidate);
                    var root = doc.RootElement;
                    if (TryReadFiniteDouble(root, "input_i", out var inputI) &&
                        TryReadFiniteDouble(root, "input_tp", out var inputTp) &&
                        TryReadFiniteDouble(root, "input_lra", out var inputLra) &&
                        TryReadFiniteDouble(root, "input_thresh", out var inputThresh) &&
                        TryReadFiniteDouble(root, "target_offset", out var targetOffset))
                    {
                        return new LoudnormMeasurement(inputI, inputTp, inputLra, inputThresh, targetOffset);
                    }
                }
                catch (JsonException)
                {
                    return null;
                }
            }

            startIndex = startIndex > 0 ? stderr.LastIndexOf('{', startIndex - 1) : -1;
        }

        return null;
    }

    private static bool TryReadFiniteDouble(JsonElement root, string propertyName, out double value)
    {
        value = 0;
        if (!root.TryGetProperty(propertyName, out var prop))
        {
            return false;
        }

        var parsed = prop.ValueKind == JsonValueKind.Number
            ? prop.TryGetDouble(out value)
            : prop.ValueKind == JsonValueKind.String &&
              double.TryParse(prop.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out value);

        return parsed && double.IsFinite(value);
    }

    private async Task ReportProgressAsync(MediaJob job, int progress, CancellationToken cancellationToken)
    {
        job.UpdateProgress(progress);
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private sealed record LoudnormMeasurement(
        double InputI,
        double InputTp,
        double InputLra,
        double InputThresh,
        double TargetOffset);
}
