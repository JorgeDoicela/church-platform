using ChurchPlatform.Domain.Broadcasting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class LiveBroadcastConfiguration : IEntityTypeConfiguration<LiveBroadcast>
{
    public void Configure(EntityTypeBuilder<LiveBroadcast> builder)
    {
        builder.ToTable("live_broadcasts", "broadcasting");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Slug).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Title).HasMaxLength(200).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(4000).IsRequired();
        builder.Property(x => x.SpeakerName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.SeriesName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.ScriptureReference).HasMaxLength(160).IsRequired();
        builder.Property(x => x.SermonNotesMarkdown).HasMaxLength(16000).IsRequired();
        builder.Property(x => x.ThumbnailUrl).HasMaxLength(1000);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.ChaptersJson).HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.CtasJson).HasColumnType("jsonb").IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.Status, x.ScheduledStartUtc });
        builder.HasIndex(x => new { x.Status, x.EndedAtUtc });
        builder.HasIndex(x => new { x.MinistryId, x.Status, x.CreatedAtUtc });

        builder.HasMany(x => x.PlatformLinks)
            .WithOne(x => x.Broadcast)
            .HasForeignKey(x => x.BroadcastId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class BroadcastPlatformLinkConfiguration : IEntityTypeConfiguration<BroadcastPlatformLink>
{
    public void Configure(EntityTypeBuilder<BroadcastPlatformLink> builder)
    {
        builder.ToTable("broadcast_platform_links", "broadcasting");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Platform).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.OriginalUrl).HasMaxLength(1000).IsRequired();
        builder.Property(x => x.EmbedUrl).HasMaxLength(1200);
        builder.Property(x => x.ExternalVideoId).HasMaxLength(160);

        builder.HasIndex(x => new { x.BroadcastId, x.Platform }).IsUnique();
        builder.HasIndex(x => new { x.BroadcastId, x.DisplayOrder });
    }
}

public sealed class BroadcastMetricSnapshotConfiguration : IEntityTypeConfiguration<BroadcastMetricSnapshot>
{
    public void Configure(EntityTypeBuilder<BroadcastMetricSnapshot> builder)
    {
        builder.ToTable("broadcast_metric_snapshots", "broadcasting");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Platform).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.Source).HasConversion<string>().HasMaxLength(32).IsRequired();

        builder.HasIndex(x => new { x.BroadcastId, x.Platform, x.CapturedAtUtc });
        builder.HasIndex(x => new { x.BroadcastId, x.CapturedAtUtc });

        builder.HasOne(x => x.Broadcast)
            .WithMany()
            .HasForeignKey(x => x.BroadcastId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class BroadcastEngagementEventConfiguration : IEntityTypeConfiguration<BroadcastEngagementEvent>
{
    public void Configure(EntityTypeBuilder<BroadcastEngagementEvent> builder)
    {
        builder.ToTable("broadcast_engagement_events", "broadcasting");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.EventType).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.Platform).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.SessionHash).HasMaxLength(64).IsRequired();
        builder.Property(x => x.DeviceType).HasMaxLength(24).IsRequired();
        builder.Property(x => x.UtmSource).HasMaxLength(80);
        builder.Property(x => x.UtmCampaign).HasMaxLength(120);
        builder.Property(x => x.ReferrerHost).HasMaxLength(160);
        builder.Property(x => x.MetadataJson).HasColumnType("jsonb").IsRequired();

        builder.HasIndex(x => new { x.BroadcastId, x.EventType, x.OccurredAtUtc });
        builder.HasIndex(x => new { x.BroadcastId, x.OccurredAtUtc });
        builder.HasIndex(x => new { x.BroadcastId, x.SessionHash });

        builder.HasOne(x => x.Broadcast)
            .WithMany()
            .HasForeignKey(x => x.BroadcastId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class BroadcastPrayerRequestConfiguration : IEntityTypeConfiguration<BroadcastPrayerRequest>
{
    public void Configure(EntityTypeBuilder<BroadcastPrayerRequest> builder)
    {
        builder.ToTable("broadcast_prayer_requests", "broadcasting");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.RequesterName).HasMaxLength(120);
        builder.Property(x => x.RequestText).HasMaxLength(1500).IsRequired();
        builder.Property(x => x.ContactInfo).HasMaxLength(200);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();

        builder.HasIndex(x => new { x.BroadcastId, x.Status, x.CreatedAtUtc });

        builder.HasOne(x => x.Broadcast)
            .WithMany()
            .HasForeignKey(x => x.BroadcastId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
