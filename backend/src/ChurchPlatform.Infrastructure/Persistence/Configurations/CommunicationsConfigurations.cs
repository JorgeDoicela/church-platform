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
