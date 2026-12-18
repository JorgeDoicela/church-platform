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
            throw new DomainException("TimeRange.InvalidStart", "El tiempo inicial debe ser un número finito mayor o igual a cero.");
        }

        if (double.IsNaN(endSeconds) || double.IsInfinity(endSeconds) || endSeconds <= startSeconds)
        {
            throw new DomainException("TimeRange.InvalidEnd", "El tiempo final debe ser estrictamente mayor que el tiempo inicial.");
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
            throw new DomainException("AudioAlignment.InvalidOffset", "El desfase debe estar entre -600,000 ms y +600,000 ms.");
        }

        if (normalizeLoudness && (targetLufs < -36.0 || targetLufs > -6.0))
        {
            throw new DomainException("AudioAlignment.InvalidTargetLufs", "El nivel objetivo (LUFS) debe estar entre -36 LUFS y -6 LUFS.");
        }

        return new AudioAlignmentOptions(offsetMilliseconds, normalizeLoudness, targetLufs);
    }
}

public sealed record AudioNormalizationOptions
{
    public double TargetLufs { get; }
    public double TruePeakDb { get; }
    public double LoudnessRange { get; }
    public int AudioBitrateKbps { get; }

    private AudioNormalizationOptions(double targetLufs, double truePeakDb, double loudnessRange, int audioBitrateKbps)
    {
        TargetLufs = targetLufs;
        TruePeakDb = truePeakDb;
        LoudnessRange = loudnessRange;
        AudioBitrateKbps = audioBitrateKbps;
    }

    public static AudioNormalizationOptions Create(
        double targetLufs = -14.0,
        double truePeakDb = -1.5,
        double loudnessRange = 11.0,
        int audioBitrateKbps = 192)
    {
        if (double.IsNaN(targetLufs) || double.IsInfinity(targetLufs) || targetLufs < -36.0 || targetLufs > -6.0)
        {
            throw new DomainException("AudioNormalization.InvalidTargetLufs", "El nivel objetivo (LUFS) debe estar entre -36 LUFS y -6 LUFS.");
        }

        if (double.IsNaN(truePeakDb) || double.IsInfinity(truePeakDb) || truePeakDb < -9.0 || truePeakDb > 0.0)
        {
            throw new DomainException("AudioNormalization.InvalidTruePeak", "El límite de pico real debe estar entre -9.0 dBTP y 0.0 dBTP.");
        }

        if (double.IsNaN(loudnessRange) || double.IsInfinity(loudnessRange) || loudnessRange < 1.0 || loudnessRange > 20.0)
        {
            throw new DomainException("AudioNormalization.InvalidLoudnessRange", "El rango dinámico (LRA) debe estar entre 1.0 LU y 20.0 LU.");
        }

        if (audioBitrateKbps is < 96 or > 320)
        {
            throw new DomainException("AudioNormalization.InvalidBitrate", "La tasa de bits de audio debe estar entre 96 kbps y 320 kbps.");
        }

        return new AudioNormalizationOptions(targetLufs, truePeakDb, loudnessRange, audioBitrateKbps);
    }
}
