using ChurchPlatform.Domain.Communications;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class MediaProjectConfiguration : IEntityTypeConfiguration<MediaProject>
{
    public void Configure(EntityTypeBuilder<MediaProject> builder)
    {
        builder.ToTable("media_projects", "communications");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Name).HasMaxLength(150).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(1000).IsRequired();

        builder.HasIndex(x => new { x.MinistryId, x.IsArchived });
    }
}

public sealed class MediaAssetConfiguration : IEntityTypeConfiguration<MediaAsset>
{
    public void Configure(EntityTypeBuilder<MediaAsset> builder)
    {
        builder.ToTable("media_assets", "communications");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.FileName).HasMaxLength(255).IsRequired();
        builder.Property(x => x.StorageKey).HasMaxLength(512).IsRequired();
        builder.Property(x => x.ContentType).HasMaxLength(120).IsRequired();
        builder.Property(x => x.AssetType).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);

        builder.HasIndex(x => x.StorageKey).IsUnique();
        builder.HasIndex(x => new { x.MinistryId, x.MediaProjectId, x.AssetType });

        builder.HasOne(x => x.MediaProject)
            .WithMany()
            .HasForeignKey(x => x.MediaProjectId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class MediaJobConfiguration : IEntityTypeConfiguration<MediaJob>
{
    public void Configure(EntityTypeBuilder<MediaJob> builder)
    {
        builder.ToTable("media_jobs", "communications");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.JobType).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.ParametersJson).HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.ErrorMessage).HasMaxLength(2000);

        builder.HasIndex(x => new { x.MinistryId, x.Status, x.CreatedAtUtc });
        builder.HasIndex(x => new { x.MinistryId, x.MediaProjectId });

        builder.HasOne(x => x.SourceAsset)
            .WithMany()
            .HasForeignKey(x => x.SourceAssetId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.SecondaryAsset)
            .WithMany()
            .HasForeignKey(x => x.SecondaryAssetId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.OutputAsset)
            .WithMany()
            .HasForeignKey(x => x.OutputAssetId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public sealed class CoordinationTaskConfiguration : IEntityTypeConfiguration<CoordinationTask>
{
    public void Configure(EntityTypeBuilder<CoordinationTask> builder)
    {
        builder.ToTable("coordination_tasks", "communications");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Title).HasMaxLength(200).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(2000).IsRequired();
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);
        builder.Property(x => x.Priority).HasConversion<string>().HasMaxLength(32);

        builder.HasIndex(x => new { x.MinistryId, x.Status });
        builder.HasIndex(x => new { x.MinistryId, x.MediaProjectId });

        builder.HasOne(x => x.MediaProject)
            .WithMany()
            .HasForeignKey(x => x.MediaProjectId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
