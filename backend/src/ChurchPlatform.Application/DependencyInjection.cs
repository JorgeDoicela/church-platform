using ChurchPlatform.Application.Broadcasting.Services;
using ChurchPlatform.Application.Communications.Services;
using ChurchPlatform.Application.Identity;
using Microsoft.Extensions.DependencyInjection;

namespace ChurchPlatform.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IPasskeyService, PasskeyService>();
        services.AddScoped<IMediaProjectService, MediaProjectService>();
        services.AddScoped<IMediaAssetService, MediaAssetService>();
        services.AddScoped<IMediaJobService, MediaJobService>();
        services.AddScoped<ICoordinationTaskService, CoordinationTaskService>();
        services.AddScoped<ILiveBroadcastService, LiveBroadcastService>();
        services.AddScoped<IBroadcastAnalyticsService, BroadcastAnalyticsService>();
        services.AddScoped<IBroadcastPrayerService, BroadcastPrayerService>();

        return services;
    }
}
