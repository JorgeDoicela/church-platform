# Arquitectura Backend: Clean Architecture (.NET 10)

## 1. Regla de Dependencias

La solución ubicada en [backend/ChurchPlatform.sln](../../backend/ChurchPlatform.sln) implementa **Clean Architecture pura** en cuatro proyectos con dirección estricta de dependencias hacia el núcleo:

```mermaid
flowchart TD
    Api["ChurchPlatform.Api (Presentación HTTP, DI)"]
    Infra["ChurchPlatform.Infrastructure (EF Core, PostgreSQL, Local Storage, BackgroundService, JWT)"]
    App["ChurchPlatform.Application (Casos de Uso, DTOs, Puertos)"]
    Domain["ChurchPlatform.Domain (Entidades, Value Objects, Invariantes)"]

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
| `ChurchPlatform.Domain` | [backend/src/ChurchPlatform.Domain](../../backend/src/ChurchPlatform.Domain) | Entidades (`Identity`, `Communications`, `Broadcasting`: `LiveBroadcast`, `BroadcastPlatformLink`, `BroadcastMetricSnapshot`, `BroadcastEngagementEvent`, `BroadcastPrayerRequest`), Value Objects (`TimeRange`, `AudioAlignmentOptions`, `BroadcastUrl`), enums, constantes de permisos (`Permissions`), `Result<T>`, `Error`, `DomainException`. |
| `ChurchPlatform.Application` | [backend/src/ChurchPlatform.Application](../../backend/src/ChurchPlatform.Application) | Puertos/Interfaces de repositorios y servicios de infraestructura (`IUnitOfWork`, `ILiveBroadcastRepository`, `IBroadcastAnalyticsRepository`, `IBroadcastPrayerRepository`, `ILivePlatformMetadataProvider`, `IYouTubeMetricsClient`, `IFileStorageService`, `IMediaJobQueue`), DTOs y servicios de casos de uso (`AuthService`, `PasskeyService`, `Media*Service`, `CoordinationTaskService`, `LiveBroadcastService`, `BroadcastAnalyticsService`, `BroadcastPrayerService`). |
| `ChurchPlatform.Infrastructure` | [backend/src/ChurchPlatform.Infrastructure](../../backend/src/ChurchPlatform.Infrastructure) | `ApplicationDbContext` (EF Core 10 + Npgsql), configuraciones `IEntityTypeConfiguration<T>`, repositorios con `.AsNoTracking()`, `DbInitializer` idempotente, JWT + PBKDF2-SHA512 + WebAuthn/FIDO2, autorización RBAC con caché corto (`PermissionAuthorizationHandler`), `LocalEphemeralFileStorageService`, `MediaJobBackgroundService` (con recuperación al arranque) y `BroadcastMetricsSyncBackgroundService` (YouTube Data API v3 + oEmbed). |
| `ChurchPlatform.Api` | [backend/src/ChurchPlatform.Api](../../backend/src/ChurchPlatform.Api) | Controladores HTTP ultradelgados (`ApiControllerBase`), `GlobalExceptionHandler` (`application/problem+json` vía `IProblemDetailsService`), `AddRateLimiter` nativo para endpoints públicos, carga de `/etc/church-platform/appsettings.Production.json`, HealthChecks (`/health`) y composición DI en `Program.cs`. |
| `ChurchPlatform.Domain.UnitTests` | [backend/tests/ChurchPlatform.Domain.UnitTests](../../backend/tests/ChurchPlatform.Domain.UnitTests) | Pruebas unitarias xUnit sobre invariantes de dominio y transiciones de estado. |

## 3. Patrones Aplicados

1. **Patrón `Result<T>` y `Error` tipado:** Los errores esperados de negocio (validación, recurso no encontrado, conflicto, credenciales inválidas) retornan `Result.Failure(Error)` sin lanzar excepciones para control de flujo. `ApiControllerBase` traduce cada `ErrorType` al código HTTP correspondiente en formato RFC 7807.
2. **Manejo Global de Excepciones:** `GlobalExceptionHandler` (`IExceptionHandler`) captura `DomainException` (HTTP `422 Unprocessable Entity`) y fallos no controlados (HTTP `500 Internal Server Error`) adjuntando `traceId` y registro estructurado.
3. **Auditoría Automática:** Toda entidad que hereda de `AuditableEntity` recibe automáticamente `CreatedAtUtc`, `CreatedBy`, `UpdatedAtUtc` y `UpdatedBy` dentro de `ApplicationDbContext.SaveChangesAsync`.
4. **Escalabilidad a Nuevos Ministerios:** Para añadir un nuevo ministerio (por ejemplo `Members`), se crea una carpeta `Members/` dentro de cada una de las 4 capas siguiendo exactamente la misma convención que `Communications/`.
