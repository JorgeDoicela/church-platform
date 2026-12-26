namespace ChurchPlatform.Api.Common;

public static class RateLimitingPolicies
{
    public const string PublicTelemetry = "public-telemetry";
    public const string PublicPrayers = "public-prayers";
    public const string AuthLogin = "auth-login";
    public const string AuthPasswordReset = "auth-password-reset";
}
