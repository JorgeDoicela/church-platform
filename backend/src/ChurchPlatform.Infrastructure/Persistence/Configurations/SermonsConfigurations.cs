using ChurchPlatform.Domain.Sermons;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class SermonSeriesConfiguration : IEntityTypeConfiguration<SermonSeries>
{
    public void Configure(EntityTypeBuilder<SermonSeries> builder)
    {
        builder.ToTable("sermon_series", "sermons");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Slug).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Title).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(2000).IsRequired();
        builder.Property(x => x.ScriptureRange).HasMaxLength(160).IsRequired();
        builder.Property(x => x.CoverImageUrl).HasMaxLength(1000);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.MinistryId, x.Status, x.DisplayOrder });
    }
}

public sealed class SermonConfiguration : IEntityTypeConfiguration<Sermon>
{
    public void Configure(EntityTypeBuilder<Sermon> builder)
    {
        builder.ToTable("sermons", "sermons");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Slug).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Title).HasMaxLength(200).IsRequired();
        builder.Property(x => x.Summary).HasMaxLength(2000).IsRequired();
        builder.Property(x => x.SpeakerName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.SpeakerRole).HasMaxLength(80).IsRequired();
        builder.Property(x => x.ScriptureReference).HasMaxLength(160).IsRequired();
        builder.Property(x => x.BibleBook).HasMaxLength(80).IsRequired();

        builder.Property(x => x.VideoPlatform).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.VideoUrl).HasMaxLength(1000);
        builder.Property(x => x.VideoEmbedUrl).HasMaxLength(1200);
        builder.Property(x => x.AudioUrl).HasMaxLength(1000);
        builder.Property(x => x.ThumbnailUrl).HasMaxLength(1000);
        builder.Property(x => x.StudyGuideUrl).HasMaxLength(1000);

        builder.Property(x => x.KeyQuote).HasMaxLength(600).IsRequired();
        builder.Property(x => x.NotesMarkdown).HasMaxLength(24000).IsRequired();
        builder.Property(x => x.TagsJson).HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.Status, x.PreachedOn });
        builder.HasIndex(x => new { x.MinistryId, x.Status, x.PreachedOn });
        builder.HasIndex(x => new { x.SeriesId, x.Status, x.PreachedOn });
        builder.HasIndex(x => new { x.Status, x.IsFeatured });
        builder.HasIndex(x => x.TagsJson).HasMethod("gin");

        builder.HasOne(x => x.Series)
            .WithMany()
            .HasForeignKey(x => x.SeriesId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
