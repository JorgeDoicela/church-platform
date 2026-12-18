using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Broadcasting;

public sealed partial class LiveBroadcast : AuditableEntity
{
    private readonly List<BroadcastPlatformLink> _platformLinks = [];

    private LiveBroadcast() { }

    public Guid MinistryId { get; private set; }
    public Guid? MediaProjectId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string SpeakerName { get; private set; } = string.Empty;
    public string SeriesName { get; private set; } = string.Empty;
    public string ScriptureReference { get; private set; } = string.Empty;
    public string SermonNotesMarkdown { get; private set; } = string.Empty;
    public string? ThumbnailUrl { get; private set; }
    public BroadcastStatus Status { get; private set; }
    public bool IsFeatured { get; private set; }
    public bool PrayerRequestsEnabled { get; private set; }
    public DateTimeOffset? ScheduledStartUtc { get; private set; }
    public DateTimeOffset? ActualStartUtc { get; private set; }
    public DateTimeOffset? EndedAtUtc { get; private set; }
    public string ChaptersJson { get; private set; } = "[]";
    public string CtasJson { get; private set; } = "[]";

    public IReadOnlyCollection<BroadcastPlatformLink> PlatformLinks => _platformLinks.AsReadOnly();

    public static LiveBroadcast Create(
        Guid ministryId,
        string title,
        string? description,
        string? speakerName,
        string? seriesName,
        string? scriptureReference,
        string? thumbnailUrl,
        DateTimeOffset? scheduledStartUtc,
        bool prayerRequestsEnabled = true,
        Guid? mediaProjectId = null,
        string? customSlug = null)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("LiveBroadcast.InvalidMinistry", "El identificador del ministerio es obligatorio.");
        }

        ValidateTitle(title);

        var trimmedTitle = title.Trim();
        var slug = GenerateSlug(string.IsNullOrWhiteSpace(customSlug) ? trimmedTitle : customSlug);

        return new LiveBroadcast
        {
            MinistryId = ministryId,
            MediaProjectId = mediaProjectId,
            Slug = slug,
            Title = trimmedTitle,
            Description = description?.Trim() ?? string.Empty,
            SpeakerName = speakerName?.Trim() ?? string.Empty,
            SeriesName = seriesName?.Trim() ?? string.Empty,
            ScriptureReference = scriptureReference?.Trim() ?? string.Empty,
            ThumbnailUrl = ValidateOptionalHttpUrl(thumbnailUrl),
            Status = scheduledStartUtc.HasValue ? BroadcastStatus.Scheduled : BroadcastStatus.Draft,
            IsFeatured = false,
            PrayerRequestsEnabled = prayerRequestsEnabled,
            ScheduledStartUtc = scheduledStartUtc,
            ChaptersJson = "[]",
            CtasJson = "[]"
        };
    }

    public void UpdateDetails(
        string title,
        string? description,
        string? speakerName,
        string? seriesName,
        string? scriptureReference,
        string? sermonNotesMarkdown,
        string? thumbnailUrl,
        DateTimeOffset? scheduledStartUtc,
        bool prayerRequestsEnabled,
        bool isFeatured,
        Guid? mediaProjectId)
    {
        ValidateTitle(title);

        Title = title.Trim();
        Description = description?.Trim() ?? string.Empty;
        SpeakerName = speakerName?.Trim() ?? string.Empty;
        SeriesName = seriesName?.Trim() ?? string.Empty;
        ScriptureReference = scriptureReference?.Trim() ?? string.Empty;
        SermonNotesMarkdown = sermonNotesMarkdown?.Trim() ?? string.Empty;
        ThumbnailUrl = ValidateOptionalHttpUrl(thumbnailUrl);
        PrayerRequestsEnabled = prayerRequestsEnabled;
        IsFeatured = isFeatured;
        MediaProjectId = mediaProjectId;

        if (Status is BroadcastStatus.Draft or BroadcastStatus.Scheduled)
        {
            ScheduledStartUtc = scheduledStartUtc;
            Status = scheduledStartUtc.HasValue ? BroadcastStatus.Scheduled : BroadcastStatus.Draft;
        }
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

    public BroadcastPlatformLink UpsertPlatformLink(
        BroadcastUrl url,
        bool isPrimary,
        bool chatEnabled,
        int displayOrder)
    {
        if (isPrimary)
        {
            foreach (var link in _platformLinks)
            {
                link.SetPrimary(false);
            }
        }

        var existing = _platformLinks.FirstOrDefault(l => l.Platform == url.Platform);
        if (existing is not null)
        {
            existing.Update(url, isPrimary, chatEnabled, displayOrder);
            EnsureSinglePrimaryLink();
            return existing;
        }

        var created = BroadcastPlatformLink.Create(Id, url, isPrimary || _platformLinks.Count == 0, chatEnabled, displayOrder);
        _platformLinks.Add(created);
        EnsureSinglePrimaryLink();
        return created;
    }

    public bool RemovePlatformLink(LivePlatform platform)
    {
        var removed = _platformLinks.RemoveAll(l => l.Platform == platform) > 0;
        if (removed)
        {
            EnsureSinglePrimaryLink();
        }

        return removed;
    }

    public void Schedule(DateTimeOffset scheduledStartUtc)
    {
        if (Status is BroadcastStatus.Live or BroadcastStatus.Archived)
        {
            throw new DomainException("LiveBroadcast.InvalidTransition", $"No se puede programar una transmisión en estado '{Status}'.");
        }

        ScheduledStartUtc = scheduledStartUtc;
        Status = BroadcastStatus.Scheduled;
    }

    public void GoLive(DateTimeOffset startedAtUtc)
    {
        if (Status == BroadcastStatus.Archived)
        {
            throw new DomainException("LiveBroadcast.InvalidTransition", "No se puede iniciar una transmisión que ya fue archivada.");
        }

        if (_platformLinks.Count == 0)
        {
            throw new DomainException("LiveBroadcast.MissingPlatformLinks", "Se requiere al menos un enlace de plataforma antes de iniciar la transmisión en vivo.");
        }

        Status = BroadcastStatus.Live;
        ActualStartUtc ??= startedAtUtc;
        EndedAtUtc = null;
    }

    public void End(DateTimeOffset endedAtUtc)
    {
        if (Status != BroadcastStatus.Live)
        {
            throw new DomainException("LiveBroadcast.InvalidTransition", $"Solo se puede finalizar una transmisión en vivo. Estado actual: '{Status}'.");
        }

        Status = BroadcastStatus.Ended;
        EndedAtUtc = endedAtUtc;
    }

    public void Archive()
    {
        if (Status == BroadcastStatus.Live)
        {
            throw new DomainException("LiveBroadcast.InvalidTransition", "Finaliza la transmisión en vivo antes de archivarla.");
        }

        Status = BroadcastStatus.Archived;
    }

    public void UpdateChaptersJson(string chaptersJson)
    {
        ChaptersJson = string.IsNullOrWhiteSpace(chaptersJson) ? "[]" : chaptersJson.Trim();
    }

    public void UpdateCtasJson(string ctasJson)
    {
        CtasJson = string.IsNullOrWhiteSpace(ctasJson) ? "[]" : ctasJson.Trim();
    }

    private void EnsureSinglePrimaryLink()
    {
        if (_platformLinks.Count == 0)
        {
            return;
        }

        if (!_platformLinks.Any(l => l.IsPrimary))
        {
            var firstEmbeddable = _platformLinks
                .OrderBy(l => l.DisplayOrder)
                .FirstOrDefault(l => l.SupportsEmbed)
                ?? _platformLinks.OrderBy(l => l.DisplayOrder).First();

            firstEmbeddable.SetPrimary(true);
        }
    }

    private static void ValidateTitle(string title)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length > 200)
        {
            throw new DomainException("LiveBroadcast.InvalidTitle", "El título de la transmisión es obligatorio y no debe superar los 200 caracteres.");
        }
    }

    private static string? ValidateOptionalHttpUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return null;
        }

        var trimmed = url.Trim();
        if (trimmed.StartsWith("/", StringComparison.Ordinal))
        {
            return trimmed;
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) || uri.Scheme is not ("https" or "http"))
        {
            throw new DomainException("LiveBroadcast.InvalidThumbnailUrl", "La URL de la miniatura debe ser una ruta relativa o HTTP/HTTPS válida.");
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
            collapsed = $"live-{Guid.NewGuid().ToString("N")[..8]}";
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

public sealed class BroadcastPlatformLink : BaseEntity
{
    private BroadcastPlatformLink() { }

    public Guid BroadcastId { get; private set; }
    public LiveBroadcast Broadcast { get; private set; } = null!;
    public LivePlatform Platform { get; private set; }
    public string OriginalUrl { get; private set; } = string.Empty;
    public string? EmbedUrl { get; private set; }
    public string? ExternalVideoId { get; private set; }
    public bool SupportsEmbed { get; private set; }
    public bool IsPrimary { get; private set; }
    public bool ChatEnabled { get; private set; }
    public int DisplayOrder { get; private set; }
    public bool IsActive { get; private set; }

    public static BroadcastPlatformLink Create(
        Guid broadcastId,
        BroadcastUrl url,
        bool isPrimary,
        bool chatEnabled,
        int displayOrder)
    {
        return new BroadcastPlatformLink
        {
            BroadcastId = broadcastId,
            Platform = url.Platform,
            OriginalUrl = url.NormalizedUrl,
            EmbedUrl = url.EmbedUrl,
            ExternalVideoId = url.ExternalVideoId,
            SupportsEmbed = url.SupportsEmbed,
            IsPrimary = isPrimary,
            ChatEnabled = chatEnabled && url.SupportsLiveChat,
            DisplayOrder = Math.Max(0, displayOrder),
            IsActive = true
        };
    }

    public void Update(BroadcastUrl url, bool isPrimary, bool chatEnabled, int displayOrder)
    {
        OriginalUrl = url.NormalizedUrl;
        EmbedUrl = url.EmbedUrl;
        ExternalVideoId = url.ExternalVideoId;
        SupportsEmbed = url.SupportsEmbed;
        IsPrimary = isPrimary;
        ChatEnabled = chatEnabled && url.SupportsLiveChat;
        DisplayOrder = Math.Max(0, displayOrder);
        IsActive = true;
    }

    public void SetPrimary(bool isPrimary) => IsPrimary = isPrimary;
}
