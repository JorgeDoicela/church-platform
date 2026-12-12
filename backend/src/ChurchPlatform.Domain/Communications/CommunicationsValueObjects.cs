using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Communications;

public sealed record TimeRange
{
    public double StartSeconds { get; }
    public double EndSeconds { get; }
    public double DurationSeconds => EndSeconds - StartSeconds;

    private TimeRange(double startSeconds, double endSeconds)
    {
        StartSeconds = startSeconds;
        EndSeconds = endSeconds;
    }

    public static TimeRange Create(double startSeconds, double endSeconds)
    {
        if (double.IsNaN(startSeconds) || double.IsInfinity(startSeconds) || startSeconds < 0)
        {
            throw new DomainException("TimeRange.InvalidStart", "Start time must be a non-negative finite number of seconds.");
        }

        if (double.IsNaN(endSeconds) || double.IsInfinity(endSeconds) || endSeconds <= startSeconds)
        {
            throw new DomainException("TimeRange.InvalidEnd", "End time must be strictly greater than start time.");
        }

        return new TimeRange(startSeconds, endSeconds);
    }
}

public sealed record AudioAlignmentOptions
{
    public int OffsetMilliseconds { get; }
    public bool NormalizeLoudness { get; }
    public double TargetLufs { get; }

    private AudioAlignmentOptions(int offsetMilliseconds, bool normalizeLoudness, double targetLufs)
    {
        OffsetMilliseconds = offsetMilliseconds;
        NormalizeLoudness = normalizeLoudness;
        TargetLufs = targetLufs;
    }

    public static AudioAlignmentOptions Create(int offsetMilliseconds, bool normalizeLoudness, double targetLufs = -14.0)
    {
        if (offsetMilliseconds is < -600_000 or > 600_000)
        {
            throw new DomainException("AudioAlignment.InvalidOffset", "Offset must be between -600,000 ms and +600,000 ms.");
        }

        if (normalizeLoudness && (targetLufs < -36.0 || targetLufs > -6.0))
        {
            throw new DomainException("AudioAlignment.InvalidTargetLufs", "Target loudness must be between -36 LUFS and -6 LUFS.");
        }

        return new AudioAlignmentOptions(offsetMilliseconds, normalizeLoudness, targetLufs);
    }
}
