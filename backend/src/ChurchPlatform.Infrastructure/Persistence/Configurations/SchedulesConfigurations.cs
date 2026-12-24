using ChurchPlatform.Domain.Schedules;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class ServiceScheduleConfiguration : IEntityTypeConfiguration<ServiceSchedule>
{
    public void Configure(EntityTypeBuilder<ServiceSchedule> builder)
    {
        builder.ToTable("service_schedules", "schedules");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Title).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Badge).HasMaxLength(60).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(1000).IsRequired();
        builder.Property(x => x.DayOfWeek).HasConversion<int>().IsRequired();
        builder.Property(x => x.StartTime).IsRequired();
        builder.Property(x => x.EndTime);
        builder.Property(x => x.DurationMinutes).IsRequired();
        builder.Property(x => x.Modality).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.Location).HasMaxLength(200).IsRequired();
        builder.Property(x => x.MeetingUrl).HasMaxLength(1000);
        builder.Property(x => x.AudienceNote).HasMaxLength(200).IsRequired();
        builder.Property(x => x.IsActive).IsRequired();
        builder.Property(x => x.ShowInHeroSummary).IsRequired();
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasIndex(x => new { x.MinistryId, x.IsActive, x.DisplayOrder, x.DayOfWeek, x.StartTime });
        builder.HasIndex(x => new { x.IsActive, x.DisplayOrder, x.DayOfWeek, x.StartTime });
    }
}
