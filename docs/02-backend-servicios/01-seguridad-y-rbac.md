# Seguridad, Autenticación y Modelo RBAC Contextual

## 1. Modelo de Autenticación

El módulo `Identity` implementa autenticación stateless con **JWT (HMAC-SHA256)** y autenticación sin contraseña mediante **Passkeys / WebAuthn (FIDO2)**.

- **Hashing de contraseñas:** PBKDF2-HMAC-SHA512 con 100,000 iteraciones, salt aleatorio de 16 bytes y comparación en tiempo constante (`CryptographicOperations.FixedTimeEquals`), implementado en [JwtAndPasswordServices.cs](../../backend/src/ChurchPlatform.Infrastructure/Auth/JwtAndPasswordServices.cs).
- **Recuperación de contraseña por correo:** Flujo stateless con tokens criptográficos de 32 bytes (`Base64Url`) almacenados exclusivamente como hash SHA-256 en `identity.password_reset_tokens`, de un solo uso y expiración configurable (por defecto 30 minutos). Verifica existencia de cuenta activa (`404` si no existe) bajo protección estricta de Rate Limiting por IP (`auth-password-reset`: 5 solicitudes / 10 min), revoca tokens previos activos y envía correo vía SMTP (`SmtpEmailSender`).
- **Passkeys / WebAuthn (FIDO2):** Autenticación biométrica (Windows Hello, Touch ID, Face ID, Android) o llaves de seguridad FIDO2, implementada en [PasskeyService.cs](../../backend/src/ChurchPlatform.Application/Identity/PasskeyService.cs), [WebAuthnServices.cs](../../backend/src/ChurchPlatform.Infrastructure/Auth/WebAuthnServices.cs) y [PasskeysController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Identity/PasskeysController.cs):
  - Exige `ResidentKey = Required` (passkeys descubribles para ingreso sin escribir correo) y `UserVerification = Required` (biometría o PIN del dispositivo).
  - Almacena challenges criptográficos de un solo uso con expiración de 3 minutos en `IMemoryCache` bajo consumo atómico anti-replay.
  - Valida firmas COSE, `origin`, `RPID` y `SignCount` (detección de autenticadores clonados conforme a W3C WebAuthn §7.2).

### 1.1 Endpoints de Autenticación Base (`/api/auth`)

Implementados en [AuthController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Identity/AuthController.cs):

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Anónimo | Valida correo y contraseña, emite `AccessToken` JWT y devuelve perfil con ministerios y permisos. | `200`, `400`, `401` |
| `POST` | `/api/auth/forgot-password` | Anónimo (`auth-password-reset`) | Valida existencia de cuenta activa, genera token temporal (hash SHA-256) y envía el enlace por correo electrónico. | `200`, `400`, `404`, `429` |
| `POST` | `/api/auth/reset-password` | Anónimo (`auth-password-reset`) | Valida el token de un solo uso y la fortaleza de la nueva contraseña, actualiza el hash PBKDF2 y revoca tokens pendientes. | `200`, `400`, `429` |
| `GET` | `/api/auth/me` | Autenticado | Devuelve el perfil actualizado del usuario autenticado (`UserProfileDto`), ministerios y permisos efectivos. | `200`, `401`, `404` |

### 1.2 Endpoints de Passkeys (`/api/auth/passkeys`)

Implementados en [PasskeysController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Identity/PasskeysController.cs):

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/passkeys/register/options` | Autenticado | Genera opciones `PublicKeyCredentialCreationOptions` y challenge de un solo uso. | `200`, `401` |
| `POST` | `/api/auth/passkeys/register/verify` | Autenticado | Verifica attestation FIDO2 y registra la llave en `identity.user_passkeys`. | `201`, `400`, `401` |
| `GET` | `/api/auth/passkeys` | Autenticado | Lista las llaves biométricas registradas del usuario actual. | `200`, `401` |
| `PATCH` | `/api/auth/passkeys/{passkeyId}` | Autenticado | Renombra el dispositivo asociado a una llave registrada. | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/auth/passkeys/{passkeyId}` | Autenticado | Revoca y elimina una llave registrada del usuario actual. | `204`, `401`, `404` |
| `POST` | `/api/auth/passkeys/login/options` | Anónimo | Genera opciones `PublicKeyCredentialRequestOptions` (con o sin filtro por correo). | `200` |
| `POST` | `/api/auth/passkeys/login/verify` | Anónimo | Verifica la firma biométrica, actualiza `SignCount`/`LastUsedAtUtc` y emite JWT. | `200`, `400`, `401` |

## 2. Modelo RBAC Basado en Permisos con Alcance por Ministerio

El sistema no verifica nombres de roles en controladores ni endpoints. Utiliza permisos atómicos evaluados con alcance contextual (`MinistryId`) en [PermissionAuthorization.cs](../../backend/src/ChurchPlatform.Infrastructure/Auth/PermissionAuthorization.cs):

1. Un `User` puede tener múltiples registros en `UserMinistryRole` con `(UserId, RoleId, MinistryId?)`.
2. Si `MinistryId` es `NULL`, el rol aplica de forma global a todos los ministerios. Si tiene un `MinistryId`, aplica únicamente a ese ministerio.
3. Cada endpoint administrativo declara `[HasPermission("modulo:recurso:accion")]`.
4. `PermissionAuthorizationHandler` extrae `ministryId` desde los parámetros de ruta (`/api/ministries/{ministryId}/...`) y valida si el usuario posee el permiso para ese ministerio o a nivel global (o si tiene `IsSuperAdmin = true`).
5. **Caché de permisos:** las evaluaciones de `HasPermissionAsync` se cachean en `IMemoryCache` durante **30 segundos** por clave `rbac:perm:{userId}:{ministryId|global}:{permission}` para evitar consultas repetitivas a PostgreSQL en ráfagas HTTP.

```mermaid
sequenceDiagram
    participant Client as Angular 21
    participant Api as Endpoint [HasPermission]
    participant Handler as PermissionAuthorizationHandler
    participant Cache as IMemoryCache (30s)
    participant Repo as IUserRepository (PostgreSQL)

    Client->>Api: Request + Bearer JWT (/api/ministries/{ministryId}/...)
    Api->>Handler: Evalúa PermissionRequirement + routeValues[ministryId]
    Handler->>Cache: Consulta rbac:perm:{userId}:{ministryId}:{perm}
    alt Cache miss
        Cache->>Repo: HasPermissionAsync(userId, permissionCode, ministryId)
        Repo-->>Cache: true / false (TTL 30s)
    end
    Cache-->>Handler: true / false
    alt Autorizado
        Handler-->>Api: context.Succeed()
        Api-->>Client: 200 / 201 / 202 / 204
    else No autorizado
        Handler-->>Api: Sin éxito
        Api-->>Client: 403 Forbidden
    end
```

## 3. Catálogo de Permisos Implementados (28 Permisos)

Definidos en [Permissions.cs](../../backend/src/ChurchPlatform.Domain/Identity/Permissions.cs) y sembrados de forma idempotente por [DbInitializer.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DbInitializer.cs):

| Código de permiso | Módulo | Descripción |
| :--- | :--- | :--- |
| `identity:users:read` | Identity | Consultar usuarios de la plataforma |
| `identity:users:manage` | Identity | Crear, editar y desactivar usuarios |
| `identity:roles:manage` | Identity | Administrar roles y asignación de permisos |
| `identity:ministries:manage` | Identity | Crear y configurar ministerios |
| `communications:projects:read` | Communications | Listar proyectos/carpetas de media |
| `communications:projects:manage` | Communications | Crear, editar y archivar proyectos |
| `communications:assets:read` | Communications | Consultar biblioteca de archivos multimedia |
| `communications:assets:upload` | Communications | Subir activos multimedia al almacenamiento temporal |
| `communications:assets:download` | Communications | Descargar activos y resultados procesados |
| `communications:assets:delete` | Communications | Eliminar activos multimedia |
| `communications:media:cut` | Communications | Encolar trabajos de corte de video/audio |
| `communications:media:align_audio` | Communications | Encolar trabajos de alineación y normalización de audio |
| `communications:media:download_external` | Communications | Encolar descargas de recursos externos hacia la biblioteca |
| `communications:tasks:read` | Communications | Ver tablero de coordinación de tareas |
| `communications:tasks:manage` | Communications | Crear y actualizar estado de tareas |
| `broadcasting:lives:read` | Broadcasting | Consultar transmisiones en vivo y archivo |
| `broadcasting:lives:manage` | Broadcasting | Crear, programar, editar y operar transmisiones |
| `broadcasting:lives:delete` | Broadcasting | Eliminar transmisiones en borrador o archivadas |
| `broadcasting:analytics:read` | Broadcasting | Consultar dashboards de analíticas y exportar CSV |
| `broadcasting:analytics:record_manual` | Broadcasting | Registrar métricas manuales de cierre (TikTok/Instagram) |
| `broadcasting:prayers:read` | Broadcasting | Leer peticiones de oración enviadas en los lives |
| `broadcasting:prayers:manage` | Broadcasting | Actualizar estado pastoral de peticiones de oración |
| `sermons:catalog:read` | Sermons | Consultar catálogo y series de sermones en el panel administrativo |
| `sermons:catalog:manage` | Sermons | Crear, editar, publicar, destacar y archivar sermones y series |
| `sermons:catalog:delete` | Sermons | Eliminar sermones y series bíblicas |
| `schedules:catalog:read` | Schedules | Consultar horarios semanales de reuniones en el panel administrativo |
| `schedules:catalog:manage` | Schedules | Crear, editar, reordenar y activar/ocultar horarios semanales |
| `schedules:catalog:delete` | Schedules | Eliminar horarios semanales de reuniones |

## 4. Roles Base Sembrados y Bootstrap Admin

Sembrados de forma idempotente por [DbInitializer.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DbInitializer.cs) junto con el ministerio `communications`:

- **Communications Leader:** Todos los permisos de los módulos `Communications`, `Broadcasting`, `Sermons` y `Schedules`.
- **Communications Volunteer:** `communications:projects:read`, `communications:assets:read`, `communications:assets:upload`, `communications:assets:download`, `communications:tasks:read`, `communications:tasks:manage`, `broadcasting:lives:read`, `broadcasting:analytics:read`, `sermons:catalog:read`, `schedules:catalog:read`.
- **Bootstrap Super Administrator:** Si `BootstrapAdmin:Email` y `BootstrapAdmin:Password` están definidos y la cuenta no existe, se crea un usuario con `IsSuperAdmin = true` asignado al rol `Communications Leader` en el ministerio `communications`.

## 5. Rate Limiting y CORS

Configurados en [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) y [RateLimitingPolicies.cs](../../backend/src/ChurchPlatform.Api/Common/RateLimitingPolicies.cs):

| Política | Algoritmo | Límite | Partición | Respuesta al exceder |
| :--- | :--- | :--- | :--- | :--- |
| `public-telemetry` | `SlidingWindow` (4 segmentos) | 60 req / 1 min | IP cliente (`X-Forwarded-For` o `RemoteIpAddress`) | `429 Too Many Requests` (`application/problem+json`, `RateLimit.Exceeded`) |
| `public-prayers` | `FixedWindow` | 5 req / 10 min | IP cliente (`X-Forwarded-For` o `RemoteIpAddress`) | `429 Too Many Requests` (`application/problem+json`, `RateLimit.Exceeded`) |
| `auth-password-reset` | `FixedWindow` | 5 req / 10 min | IP cliente (`X-Forwarded-For` o `RemoteIpAddress`) | `429 Too Many Requests` (`application/problem+json`, `RateLimit.Exceeded`) |

- **CORS (`FrontendPolicy`):** permite únicamente los orígenes configurados en `Cors:AllowedOrigins` (por defecto `["http://localhost:4200"]`), con credenciales habilitadas y cualquier método/cabecera.
