using ChurchPlatform.Application.Broadcasting.Services;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Application.Identity;
using ChurchPlatform.Application.Schedules.Services;
using ChurchPlatform.Application.Sermons.Services;
using Microsoft.Extensions.DependencyInjection;

namespace ChurchPlatform.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IPasswordResetService, PasswordResetService>();
        services.AddScoped<IPasskeyService, PasskeyService>();
        services.AddScoped<IMediaProjectService, MediaProjectService>();
        services.AddScoped<IMediaAssetService, MediaAssetService>();
        services.AddScoped<IMediaJobService, MediaJobService>();
        services.AddScoped<ICoordinationTaskService, CoordinationTaskService>();
        services.AddScoped<ILiveBroadcastService, LiveBroadcastService>();
        services.AddScoped<IBroadcastAnalyticsService, BroadcastAnalyticsService>();
        services.AddScoped<IBroadcastPrayerService, BroadcastPrayerService>();
        services.AddScoped<ISermonService, SermonService>();
        services.AddScoped<ISermonSeriesService, SermonSeriesService>();
        services.AddScoped<IServiceScheduleService, ServiceScheduleService>();

        return services;
    }
}
