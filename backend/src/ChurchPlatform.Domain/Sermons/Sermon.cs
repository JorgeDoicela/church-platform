using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Sermons;

public sealed partial class Sermon : AuditableEntity
{
    private Sermon() { }

    public Guid MinistryId { get; private set; }
    public Guid? SeriesId { get; private set; }
    public SermonSeries? Series { get; private set; }
    public Guid? LiveBroadcastId { get; private set; }

    public string Slug { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Summary { get; private set; } = string.Empty;
    public string SpeakerName { get; private set; } = string.Empty;
    public string SpeakerRole { get; private set; } = string.Empty;
    public DateOnly PreachedOn { get; private set; }
    public string ScriptureReference { get; private set; } = string.Empty;
    public string BibleBook { get; private set; } = string.Empty;

    public SermonVideoPlatform VideoPlatform { get; private set; }
    public string? VideoUrl { get; private set; }
    public string? VideoEmbedUrl { get; private set; }
    public string? AudioUrl { get; private set; }
    public string? ThumbnailUrl { get; private set; }
    public string? StudyGuideUrl { get; private set; }

    public string KeyQuote { get; private set; } = string.Empty;
    public string NotesMarkdown { get; private set; } = string.Empty;
    public string TagsJson { get; private set; } = "[]";
    public int? DurationSeconds { get; private set; }

    public SermonStatus Status { get; private set; }
    public bool IsFeatured { get; private set; }
    public DateTimeOffset? PublishedAtUtc { get; private set; }
    public long ViewCount { get; private set; }

    public static Sermon Create(
        Guid ministryId,
        string title,
        string? summary,
        string speakerName,
        string? speakerRole,
        DateOnly preachedOn,
        string? scriptureReference,
        string? bibleBook,
        string? videoUrl,
        string? audioUrl,
        string? thumbnailUrl,
        string? studyGuideUrl,
        string? keyQuote,
        string? notesMarkdown,
        string? tagsJson,
        int? durationSeconds,
        Guid? seriesId = null,
        Guid? liveBroadcastId = null,
        string? customSlug = null)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("Sermon.InvalidMinistry", "El identificador del ministerio es obligatorio.");
        }

        ValidateTitle(title);
        ValidateSpeaker(speakerName);
        ValidateDuration(durationSeconds);

        var media = ParseOptionalVideoUrl(videoUrl);
        var resolvedThumbnail = ValidateOptionalUrl(thumbnailUrl, "Sermon.InvalidThumbnailUrl", "miniatura")
            ?? media?.SuggestedThumbnailUrl;

        var trimmedTitle = title.Trim();
        var slug = GenerateSlug(string.IsNullOrWhiteSpace(customSlug) ? trimmedTitle : customSlug);

        return new Sermon
        {
            MinistryId = ministryId,
            SeriesId = seriesId,
            LiveBroadcastId = liveBroadcastId,
            Slug = slug,
            Title = trimmedTitle,
            Summary = summary?.Trim() ?? string.Empty,
            SpeakerName = speakerName.Trim(),
            SpeakerRole = string.IsNullOrWhiteSpace(speakerRole) ? "Pastor" : speakerRole.Trim(),
            PreachedOn = preachedOn,
            ScriptureReference = scriptureReference?.Trim() ?? string.Empty,
            BibleBook = bibleBook?.Trim() ?? string.Empty,
            VideoPlatform = media?.Platform ?? SermonVideoPlatform.None,
            VideoUrl = media?.NormalizedUrl,
            VideoEmbedUrl = media?.EmbedUrl,
            AudioUrl = ValidateOptionalUrl(audioUrl, "Sermon.InvalidAudioUrl", "audio"),
            ThumbnailUrl = resolvedThumbnail,
            StudyGuideUrl = ValidateOptionalUrl(studyGuideUrl, "Sermon.InvalidStudyGuideUrl", "guía de estudio"),
            KeyQuote = keyQuote?.Trim() ?? string.Empty,
            NotesMarkdown = notesMarkdown?.Trim() ?? string.Empty,
            TagsJson = string.IsNullOrWhiteSpace(tagsJson) ? "[]" : tagsJson.Trim(),
            DurationSeconds = durationSeconds,
            Status = SermonStatus.Draft,
            IsFeatured = false,
            PublishedAtUtc = null,
            ViewCount = 0
        };
    }

    public void UpdateDetails(
        string title,
        string? summary,
        string speakerName,
        string? speakerRole,
        DateOnly preachedOn,
        string? scriptureReference,
        string? bibleBook,
        string? videoUrl,
        string? audioUrl,
        string? thumbnailUrl,
        string? studyGuideUrl,
        string? keyQuote,
        string? notesMarkdown,
        string? tagsJson,
        int? durationSeconds,
        Guid? seriesId,
        Guid? liveBroadcastId)
    {
        ValidateTitle(title);
        ValidateSpeaker(speakerName);
        ValidateDuration(durationSeconds);

        var media = ParseOptionalVideoUrl(videoUrl);
        var resolvedThumbnail = ValidateOptionalUrl(thumbnailUrl, "Sermon.InvalidThumbnailUrl", "miniatura")
            ?? media?.SuggestedThumbnailUrl;

        Title = title.Trim();
        Summary = summary?.Trim() ?? string.Empty;
        SpeakerName = speakerName.Trim();
        SpeakerRole = string.IsNullOrWhiteSpace(speakerRole) ? "Pastor" : speakerRole.Trim();
        PreachedOn = preachedOn;
        ScriptureReference = scriptureReference?.Trim() ?? string.Empty;
        BibleBook = bibleBook?.Trim() ?? string.Empty;
        VideoPlatform = media?.Platform ?? SermonVideoPlatform.None;
        VideoUrl = media?.NormalizedUrl;
        VideoEmbedUrl = media?.EmbedUrl;
        AudioUrl = ValidateOptionalUrl(audioUrl, "Sermon.InvalidAudioUrl", "audio");
        ThumbnailUrl = resolvedThumbnail;
        StudyGuideUrl = ValidateOptionalUrl(studyGuideUrl, "Sermon.InvalidStudyGuideUrl", "guía de estudio");
        KeyQuote = keyQuote?.Trim() ?? string.Empty;
        NotesMarkdown = notesMarkdown?.Trim() ?? string.Empty;
        TagsJson = string.IsNullOrWhiteSpace(tagsJson) ? "[]" : tagsJson.Trim();
        DurationSeconds = durationSeconds;
        SeriesId = seriesId;
        LiveBroadcastId = liveBroadcastId;
    }

    public void Publish(DateTimeOffset utcNow)
    {
        if (Status == SermonStatus.Published)
        {
            return;
        }

        Status = SermonStatus.Published;
        PublishedAtUtc ??= utcNow;
    }

    public void Unpublish()
    {
        Status = SermonStatus.Draft;
        IsFeatured = false;
    }

    public void Archive()
    {
        Status = SermonStatus.Archived;
        IsFeatured = false;
    }

    public void SetFeatured(bool isFeatured)
    {
        if (isFeatured && Status != SermonStatus.Published)
        {
            throw new DomainException(
                "Sermon.CannotFeatureUnpublished",
                "Solo un sermón publicado puede destacarse en la portada.");
        }

        IsFeatured = isFeatured;
    }

    public void DetachSeries()
    {
        SeriesId = null;
    }

    public void EnsureUniqueSlugSuffix(string suffix)
    {
        var cleanSuffix = SlugInvalidCharsRegex().Replace(suffix.Trim().ToLowerInvariant(), string.Empty);
        if (string.IsNullOrWhiteSpace(cleanSuffix))
        {
            return;
        }

        var maxBase = Math.Max(1, 140 - cleanSuffix.Length - 1);
        var basePart = Slug.Length > maxBase ? Slug[..maxBase].TrimEnd('-') : Slug;
        Slug = $"{basePart}-{cleanSuffix}";
    }

    private static SermonMediaUrl? ParseOptionalVideoUrl(string? videoUrl)
    {
        if (string.IsNullOrWhiteSpace(videoUrl))
        {
            return null;
        }

        return SermonMediaUrl.Parse(videoUrl);
    }

    private static void ValidateTitle(string title)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length > 200)
        {
            throw new DomainException(
                "Sermon.InvalidTitle",
                "El título del sermón es obligatorio y no debe superar los 200 caracteres.");
        }
    }

    private static void ValidateSpeaker(string speakerName)
    {
        if (string.IsNullOrWhiteSpace(speakerName) || speakerName.Trim().Length > 160)
        {
            throw new DomainException(
                "Sermon.InvalidSpeaker",
                "El nombre del predicador es obligatorio y no debe superar los 160 caracteres.");
        }
    }

    private static void ValidateDuration(int? durationSeconds)
    {
        if (durationSeconds.HasValue && (durationSeconds.Value < 0 || durationSeconds.Value > 86400))
        {
            throw new DomainException(
                "Sermon.InvalidDuration",
                "La duración debe estar entre 0 y 86400 segundos.");
        }
    }

    private static string? ValidateOptionalUrl(string? url, string errorCode, string fieldLabel)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return null;
        }

        var trimmed = url.Trim();
        if (trimmed.Length > 1000)
        {
            throw new DomainException(errorCode, $"La URL de {fieldLabel} excede los 1000 caracteres.");
        }

        if (trimmed.StartsWith("/", StringComparison.Ordinal))
        {
            return trimmed;
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) || uri.Scheme is not ("https" or "http"))
        {
            throw new DomainException(errorCode, $"La URL de {fieldLabel} debe ser una ruta relativa o HTTP/HTTPS válida.");
        }

        return uri.AbsoluteUri;
    }

    public static string GenerateSlug(string input)
    {
        var normalized = input.Trim().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);

        foreach (var ch in normalized)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (category != UnicodeCategory.NonSpacingMark)
            {
                builder.Append(char.ToLowerInvariant(ch));
            }
        }

        var ascii = builder.ToString().Normalize(NormalizationForm.FormC);
        var hyphenated = SlugSeparatorRegex().Replace(ascii, "-");
        var cleaned = SlugInvalidCharsRegex().Replace(hyphenated, string.Empty);
        var collapsed = MultiHyphenRegex().Replace(cleaned, "-").Trim('-');

        if (string.IsNullOrWhiteSpace(collapsed))
        {
            collapsed = $"sermon-{Guid.NewGuid().ToString("N")[..8]}";
        }

        return collapsed.Length > 140 ? collapsed[..140].TrimEnd('-') : collapsed;
    }

    [GeneratedRegex(@"[\s_]+", RegexOptions.Compiled)]
    private static partial Regex SlugSeparatorRegex();

    [GeneratedRegex(@"[^a-z0-9-]", RegexOptions.Compiled)]
    private static partial Regex SlugInvalidCharsRegex();

    [GeneratedRegex(@"-{2,}", RegexOptions.Compiled)]
    private static partial Regex MultiHyphenRegex();
}
