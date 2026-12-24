using System.Threading.Channels;
using ChurchPlatform.Application.Common.Interfaces;

namespace ChurchPlatform.Infrastructure.Media;

public sealed class MediaProcessingOptions
{
    public const string SectionName = "MediaProcessing";
    public string FfmpegPath { get; init; } = "ffmpeg";
    public string YtDlpPath { get; init; } = "yt-dlp";
    public string TempDirectory { get; init; } = "./media-temp/work";
    public int MaxConcurrentJobs { get; init; } = 2;
    public int DownloadTimeoutMinutes { get; init; } = 20;
    public int MaxDownloadFileSizeMb { get; init; } = 1500;
}

public sealed class InProcessMediaJobQueue : IMediaJobQueue
{
    private readonly Channel<Guid> _channel = Channel.CreateUnbounded<Guid>(new UnboundedChannelOptions
    {
        SingleReader = false,
        SingleWriter = false
    });

    public ValueTask EnqueueAsync(Guid mediaJobId, CancellationToken cancellationToken = default)
    {
        return _channel.Writer.WriteAsync(mediaJobId, cancellationToken);
    }

    public IAsyncEnumerable<Guid> DequeueAllAsync(CancellationToken cancellationToken)
    {
        return _channel.Reader.ReadAllAsync(cancellationToken);
    }
}
