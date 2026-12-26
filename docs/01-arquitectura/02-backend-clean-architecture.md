# Arquitectura Backend: Clean Architecture (.NET 10)

## 1. Regla de Dependencias

La solución ubicada en [backend/ChurchPlatform.sln](../../backend/ChurchPlatform.sln) implementa **Clean Architecture pura** en cuatro proyectos con dirección estricta de dependencias hacia el núcleo:

```mermaid
flowchart TD
    Api["ChurchPlatform.Api (Presentación HTTP, DI, Rate Limiting)"]
    Infra["ChurchPlatform.Infrastructure (EF Core, PostgreSQL, Storage, Workers, WebAuthn, JWT)"]
    App["ChurchPlatform.Application (Casos de Uso, DTOs, Puertos)"]
    Domain["ChurchPlatform.Domain (Entidades, Value Objects, Invariantes, Result)"]

    Api --> App
    Api --> Infra
    Infra --> App
    App --> Domain
```

> [!IMPORTANT]
> `ChurchPlatform.Domain` no referencia ningún paquete NuGet externo ni ningún otro proyecto. `ChurchPlatform.Application` solo referencia `Domain` y abstracciones de DI/logging; no tiene referencia a `EntityFrameworkCore` ni `Npgsql`.

## 2. Responsabilidad de Cada Capa

| Proyecto | Ruta relativa | Responsabilidades |
| :--- | :--- | :--- |
| `ChurchPlatform.Domain` | [backend/src/ChurchPlatform.Domain](../../backend/src/ChurchPlatform.Domain) | Entidades agrupadas por dominio: `Identity` (`User`, `Ministry`, `Role`, `Permission`, `RolePermission`, `UserMinistryRole`, `UserPasskey`, `PasswordResetToken`), `Communications` (`MediaProject`, `CoordinationTask`), `Broadcasting` (`LiveBroadcast`, `BroadcastPlatformLink`, `BroadcastMetricSnapshot`, `BroadcastEngagementEvent`, `BroadcastPrayerRequest`), `Sermons` (`SermonSeries`, `Sermon`) y `Schedules` (`ServiceSchedule`). Value Objects (`BroadcastUrl`, `SermonMediaUrl`), enums, constantes de permisos (`Permissions`), `Result<T>`, `Error`, `DomainException`, `BaseEntity`, `AuditableEntity`, `IDomainEvent`. |
| `ChurchPlatform.Application` | [backend/src/ChurchPlatform.Application](../../backend/src/ChurchPlatform.Application) | Puertos/Interfaces de repositorios y servicios (`IUnitOfWork`, `IUserRepository`, `IMinistryRepository`, `IPasskeyRepository`, `IPasswordResetTokenRepository`, `IMediaProjectRepository`, `ICoordinationTaskRepository`, `ILiveBroadcastRepository`, `IBroadcastAnalyticsRepository`, `IBroadcastPrayerRepository`, `ISermonRepository`, `ISermonSeriesRepository`, `IServiceScheduleRepository`, `IPublicImageStorageService`, `IWebAuthnProvider`, `IAnalyticsSaltProvider`, `ILivePlatformMetadataProvider`, `IYouTubeMetricsClient`, `ISermonVideoMetadataProvider`), DTOs y servicios de casos de uso (`AuthService`, `PasswordResetService`, `PasskeyService`, `MediaProjectService`, `CoordinationTaskService`, `LiveBroadcastService`, `BroadcastAnalyticsService`, `BroadcastPrayerService`, `SermonService`, `SermonSeriesService`, `ServiceScheduleService`). |
| `ChurchPlatform.Infrastructure` | [backend/src/ChurchPlatform.Infrastructure](../../backend/src/ChurchPlatform.Infrastructure) | `ApplicationDbContext` (EF Core 10 + Npgsql con transacciones explícitas en `IUnitOfWork`), configuraciones `IEntityTypeConfiguration<T>`, repositorios con `.AsNoTracking()` y `.AsSplitQuery()`, `DbInitializer` idempotente, `DevelopmentCorpusSeeder`, JWT + PBKDF2-SHA512 + WebAuthn/FIDO2 (`WebAuthnServices`), autorización RBAC con caché de 30s (`PermissionAuthorizationHandler`), `PublicWebpImageStorageService`, `BroadcastMetricsSyncBackgroundService` (YouTube Data API v3), `PlatformMetadataProvider` y `SermonVideoMetadataProvider` (oEmbed). |
| `ChurchPlatform.Api` | [backend/src/ChurchPlatform.Api](../../backend/src/ChurchPlatform.Api) | Controladores HTTP ultradelgados (`ApiControllerBase`), `GlobalExceptionHandler` (`application/problem+json` vía `IProblemDetailsService`, manejo de `OperationCanceledException` y `DbUpdateConcurrencyException`), mensajes de model binding en español, `UseForwardedHeaders`, `AddOutputCache` etiquetado con invalidación en mutaciones, `AddResponseCompression`, `AddRateLimiter` nativo, política CORS `FrontendPolicy`, carga de `/etc/church_platform/appsettings.{Environment}.json`, HealthCheck real a PostgreSQL (`/health`) y composición DI en `Program.cs`. |
| `ChurchPlatform.Domain.UnitTests` | [backend/tests/ChurchPlatform.Domain.UnitTests](../../backend/tests/ChurchPlatform.Domain.UnitTests) | Pruebas unitarias xUnit sobre invariantes de dominio y transiciones de estado (`UserPasskeyTests`, `PasswordResetDomainTests`, `CommunicationsDomainTests`, `BroadcastingDomainTests`, `SermonsDomainTests`, `SchedulesDomainTests`). |

## 3. Patrones Aplicados y Mapeo RFC 7807

1. **Patrón `Result<T>` y `Error` tipado:** Los errores esperados de negocio retornan `Result.Failure(Error)` sin lanzar excepciones para control de flujo. [ApiControllerBase.cs](../../backend/src/ChurchPlatform.Api/Common/ApiControllerBase.cs) y [GlobalExceptionHandler.cs](../../backend/src/ChurchPlatform.Api/Middleware/GlobalExceptionHandler.cs) traducen cada origen al estándar **RFC 7807 (`application/problem+json`)**:

| Origen / `ErrorType` | Código HTTP | Campo `title` |
| :--- | :--- | :--- |
| `ErrorType.Validation` / ModelState inválido | `400 Bad Request` | `error.Code` o `Validation.Failed` |
| `ErrorType.Unauthorized` | `401 Unauthorized` | `error.Code` |
| `ErrorType.Forbidden` | `403 Forbidden` | `error.Code` |
| `ErrorType.NotFound` | `404 Not Found` | `error.Code` |
| `ErrorType.Conflict` | `409 Conflict` | `error.Code` |
| `DomainException` (regla de dominio violada) | `422 Unprocessable Entity` | `domainEx.Code` |
| Política `RateLimitingPolicies` excedida | `429 Too Many Requests` | `RateLimit.Exceeded` |
| `ErrorType.Failure` / excepción no controlada | `500 Internal Server Error` | `error.Code` o `Internal.ServerError` |

2. **Auditoría Automática:** Toda entidad que hereda de `AuditableEntity` recibe automáticamente `CreatedAtUtc`, `CreatedBy`, `UpdatedAtUtc` y `UpdatedBy` dentro de `ApplicationDbContext.SaveChangesAsync` usando `IDateTimeProvider` e `ICurrentUserService`.
3. **Disciplina de Compilación y Paquetes:** [Directory.Build.props](../../backend/Directory.Build.props) habilita `<Nullable>enable</Nullable>`, `<ImplicitUsings>enable</ImplicitUsings>`, `<AnalysisLevel>latest</AnalysisLevel>` y `<EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>` en toda la solución. `ChurchPlatform.Infrastructure` limita sus dependencias externas a `Fido2`, `Microsoft.AspNetCore.Authentication.JwtBearer`, `Microsoft.EntityFrameworkCore` y `Npgsql.EntityFrameworkCore.PostgreSQL`.
4. **Escalabilidad a Nuevos Ministerios:** Para añadir un nuevo ministerio (por ejemplo `Members`), se crea una carpeta `Members/` dentro de cada una de las 4 capas siguiendo la misma convención que `Communications/`, `Broadcasting/` y `Sermons/`, junto con su schema dedicado en PostgreSQL y sus constantes de permisos en `Permissions.cs`.
