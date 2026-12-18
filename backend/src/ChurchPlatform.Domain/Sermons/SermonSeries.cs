using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Sermons;

public sealed partial class SermonSeries : AuditableEntity
{
    private SermonSeries() { }

    public Guid MinistryId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string ScriptureRange { get; private set; } = string.Empty;
    public string? CoverImageUrl { get; private set; }
    public SermonSeriesStatus Status { get; private set; }
    public int DisplayOrder { get; private set; }

    public static SermonSeries Create(
        Guid ministryId,
        string title,
        string? description,
        string? scriptureRange,
        string? coverImageUrl,
        int displayOrder = 0,
        string? customSlug = null)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("SermonSeries.InvalidMinistry", "El identificador del ministerio es obligatorio.");
        }

        ValidateTitle(title);

        var trimmedTitle = title.Trim();
        var slug = GenerateSlug(string.IsNullOrWhiteSpace(customSlug) ? trimmedTitle : customSlug);

        return new SermonSeries
        {
            MinistryId = ministryId,
            Slug = slug,
            Title = trimmedTitle,
            Description = description?.Trim() ?? string.Empty,
            ScriptureRange = scriptureRange?.Trim() ?? string.Empty,
            CoverImageUrl = ValidateOptionalUrl(coverImageUrl),
            Status = SermonSeriesStatus.Active,
            DisplayOrder = Math.Max(0, displayOrder)
        };
    }

    public void Update(
        string title,
        string? description,
        string? scriptureRange,
        string? coverImageUrl,
        SermonSeriesStatus status,
        int displayOrder)
    {
        ValidateTitle(title);

        Title = title.Trim();
        Description = description?.Trim() ?? string.Empty;
        ScriptureRange = scriptureRange?.Trim() ?? string.Empty;
        CoverImageUrl = ValidateOptionalUrl(coverImageUrl);
        Status = status;
        DisplayOrder = Math.Max(0, displayOrder);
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

    private static void ValidateTitle(string title)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length > 160)
        {
            throw new DomainException(
                "SermonSeries.InvalidTitle",
                "El título de la serie es obligatorio y no debe superar los 160 caracteres.");
        }
    }

    private static string? ValidateOptionalUrl(string? url)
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
            throw new DomainException(
                "SermonSeries.InvalidCoverImageUrl",
                "La URL de la portada de la serie debe ser una ruta relativa o HTTP/HTTPS válida.");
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
            collapsed = $"serie-{Guid.NewGuid().ToString("N")[..8]}";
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
