using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Infrastructure.Auth;
using ChurchPlatform.Infrastructure.Broadcasting;
using ChurchPlatform.Infrastructure.Email;
using ChurchPlatform.Infrastructure.Media;
using ChurchPlatform.Infrastructure.Persistence;
using ChurchPlatform.Infrastructure.Persistence.Repositories;
using ChurchPlatform.Infrastructure.Sermons;
using ChurchPlatform.Infrastructure.Storage;
using Fido2NetLib;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ChurchPlatform.Infrastructure;

public sealed class SystemDateTimeProvider : IDateTimeProvider
{
    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;
}

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString)
            || connectionString.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Connection string 'ConnectionStrings:DefaultConnection' is not configured. Define it via 'dotnet user-secrets' (Development) or /etc/church_platform/appsettings.Production.json (Production).");
        }

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql =>
                npgsql.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName)));

        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<ApplicationDbContext>());
        services.AddScoped<DbInitializer>();
        services.AddScoped<DevelopmentCorpusSeeder>();

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IPasskeyRepository, PasskeyRepository>();
        services.AddScoped<IPasswordResetTokenRepository, PasswordResetTokenRepository>();
        services.AddScoped<IMinistryRepository, MinistryRepository>();
        services.AddScoped<IMediaProjectRepository, MediaProjectRepository>();
        services.AddScoped<IMediaAssetRepository, MediaAssetRepository>();
        services.AddScoped<IMediaJobRepository, MediaJobRepository>();
        services.AddScoped<ICoordinationTaskRepository, CoordinationTaskRepository>();
        services.AddScoped<ILiveBroadcastRepository, LiveBroadcastRepository>();
        services.AddScoped<IBroadcastAnalyticsRepository, BroadcastAnalyticsRepository>();
        services.AddScoped<IBroadcastPrayerRepository, BroadcastPrayerRepository>();
        services.AddScoped<ISermonRepository, SermonRepository>();
        services.AddScoped<ISermonSeriesRepository, SermonSeriesRepository>();
        services.AddScoped<IServiceScheduleRepository, ServiceScheduleRepository>();
        services.AddScoped<ISermonVideoMetadataProvider, SermonVideoMetadataProvider>();
        services.AddScoped<ILivePlatformMetadataProvider, PlatformMetadataProvider>();
        services.AddSingleton<IYouTubeMetricsClient, YouTubeMetricsClient>();
        services.AddSingleton<IAnalyticsSaltProvider, ConfiguredAnalyticsSaltProvider>();

        services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddSingleton<IPasswordResetLinkBuilder, PasswordResetLinkBuilder>();
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();

        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.SectionName));
        services.Configure<WebAuthnOptions>(configuration.GetSection(WebAuthnOptions.SectionName));
        services.Configure<StorageOptions>(configuration.GetSection(StorageOptions.SectionName));
        services.Configure<PublicMediaOptions>(configuration.GetSection(PublicMediaOptions.SectionName));
        services.Configure<MediaProcessingOptions>(configuration.GetSection(MediaProcessingOptions.SectionName));
        services.Configure<YouTubeApiOptions>(configuration.GetSection(YouTubeApiOptions.SectionName));
        services.Configure<BroadcastingAnalyticsOptions>(configuration.GetSection(BroadcastingAnalyticsOptions.SectionName));

        services.AddMemoryCache();
        var webAuthnOptions = configuration.GetSection(WebAuthnOptions.SectionName).Get<WebAuthnOptions>()
            ?? new WebAuthnOptions();

        services.AddSingleton<IFido2>(_ => new Fido2(new Fido2Configuration
        {
            RPID = webAuthnOptions.RpId,
            RPName = webAuthnOptions.RpName,
            Origins = new HashSet<string>(webAuthnOptions.Origins, StringComparer.OrdinalIgnoreCase),
            TimestampDriftTolerance = webAuthnOptions.TimestampDriftTolerance
        }));
        services.AddSingleton<IWebAuthnChallengeStore, InMemoryWebAuthnChallengeStore>();
        services.AddScoped<IWebAuthnProvider, Fido2WebAuthnProvider>();

        services.AddSingleton<IFileStorageService, LocalEphemeralFileStorageService>();
        services.AddSingleton<IPublicImageStorageService, PublicWebpImageStorageService>();
        services.AddSingleton<InProcessMediaJobQueue>();
        services.AddSingleton<IMediaJobQueue>(sp => sp.GetRequiredService<InProcessMediaJobQueue>());
        services.AddScoped<IExternalMediaDownloader, YtDlpExternalMediaDownloader>();
        services.AddScoped<MediaJobProcessor>();

        services.AddHostedService<MediaJobBackgroundService>();
        services.AddHostedService<EphemeralStorageCleanupService>();
        services.AddHostedService<BroadcastMetricsSyncBackgroundService>();

        services.AddHttpClient("ExternalMediaDownload", client =>
        {
            client.Timeout = TimeSpan.FromMinutes(15);
        });

        services.AddHttpClient("BroadcastOEmbed", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(5);
        });

        services.AddHttpClient("YouTubeDataApi", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(10);
        });

        var jwtOptions = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
            ?? throw new InvalidOperationException("Jwt configuration section is missing.");

        if (string.IsNullOrWhiteSpace(jwtOptions.Issuer) || string.IsNullOrWhiteSpace(jwtOptions.Audience))
        {
            throw new InvalidOperationException("Jwt:Issuer and Jwt:Audience must be configured.");
        }

        if (string.IsNullOrWhiteSpace(jwtOptions.SecretKey)
            || jwtOptions.SecretKey.Length < 32
            || jwtOptions.SecretKey.Contains("REPLACE_WITH_", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Jwt:SecretKey must be configured with a secure secret of at least 32 characters via 'dotnet user-secrets' (Development) or /etc/church_platform/appsettings.Production.json (Production).");
        }

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtOptions.Issuer,
                    ValidAudience = jwtOptions.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SecretKey)),
                    ClockSkew = TimeSpan.FromSeconds(30)
                };
            });

        services.AddSingleton<IAuthorizationPolicyProvider, PermissionAuthorizationPolicyProvider>();
        services.AddSingleton<IAuthorizationHandler, PermissionAuthorizationHandler>();
        services.AddAuthorization();

        return services;
    }
}
