# Seguridad, Autenticación y Modelo RBAC Contextual

## 1. Modelo de Autenticación

El módulo `Identity` implementa autenticación stateless con **JWT (HMAC-SHA256)**.

- **Hashing de contraseñas:** PBKDF2-HMAC-SHA512 con 100,000 iteraciones, salt aleatorio de 16 bytes y comparación en tiempo constante (`CryptographicOperations.FixedTimeEquals`), implementado en [JwtAndPasswordServices.cs](../../backend/src/ChurchPlatform.Infrastructure/Auth/JwtAndPasswordServices.cs).
- **Passkeys / WebAuthn (FIDO2):** Autenticación sin contraseña mediante biometría del dispositivo (Windows Hello, Touch ID, Face ID, Android) o llaves de seguridad FIDO2, implementada en [PasskeyService.cs](../../backend/src/ChurchPlatform.Application/Identity/PasskeyService.cs), [WebAuthnServices.cs](../../backend/src/ChurchPlatform.Infrastructure/Auth/WebAuthnServices.cs) y [PasskeysController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Identity/PasskeysController.cs):
  - Exige `ResidentKey = Required` (passkeys descubribles para ingreso sin escribir correo) y `UserVerification = Required` (biometría o PIN del dispositivo).
  - Almacena challenges criptográficos de un solo uso con expiración de 3 minutos en `IMemoryCache` bajo consumo atómico anti-replay.
  - Valida firmas COSE, `origin`, `RPID` y `SignCount` (detección de autenticadores clonados conforme a W3C WebAuthn §7.2).

### Endpoints de Passkeys (`/api/auth/passkeys`)

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/passkeys/register/options` | Autenticado | Genera opciones `PublicKeyCredentialCreationOptions` y challenge de un solo uso. |
| `POST` | `/api/auth/passkeys/register/verify` | Autenticado | Verifica attestation FIDO2 y registra la llave en `identity.user_passkeys`. |
| `GET` | `/api/auth/passkeys` | Autenticado | Lista las llaves biométricas registradas del usuario actual. |
| `PATCH` | `/api/auth/passkeys/{passkeyId}` | Autenticado | Renombra el dispositivo asociado a una llave registrada. |
| `DELETE` | `/api/auth/passkeys/{passkeyId}` | Autenticado | Revoca y elimina una llave registrada del usuario actual. |
| `POST` | `/api/auth/passkeys/login/options` | Anónimo | Genera opciones `PublicKeyCredentialRequestOptions` (con o sin filtro por correo). |
| `POST` | `/api/auth/passkeys/login/verify` | Anónimo | Verifica la firma biométrica, actualiza `SignCount`/`LastUsedAtUtc` y emite JWT. |

## 2. Modelo RBAC Basado en Permisos con Alcance por Ministerio

El sistema no verifica nombres de roles en controladores ni endpoints. En su lugar, utiliza permisos atómicos evaluados con alcance contextual (`MinistryId`) en [PermissionAuthorization.cs](../../backend/src/ChurchPlatform.Infrastructure/Auth/PermissionAuthorization.cs):

1. Un `User` puede tener múltiples registros en `UserMinistryRole` con `(UserId, RoleId, MinistryId?)`.
2. Si `MinistryId` es `NULL`, el rol aplica de forma global a todos los ministerios. Si tiene un `MinistryId`, aplica únicamente a ese ministerio.
3. Cada endpoint declara `[HasPermission("modulo:recurso:accion")]`.
4. `PermissionAuthorizationHandler` extrae `ministryId` desde los parámetros de ruta (`/api/ministries/{ministryId}/...`) y valida en base de datos si el usuario posee el permiso para ese ministerio o a nivel global (o si tiene `IsSuperAdmin = true`).

```mermaid
sequenceDiagram
    participant Client as Angular 21
    participant Api as Endpoint [HasPermission]
    participant Handler as PermissionAuthorizationHandler
    participant Repo as IUserRepository (PostgreSQL)

    Client->>Api: Request + Bearer JWT (/api/ministries/{ministryId}/...)
    Api->>Handler: Evalúa PermissionRequirement + routeValues[ministryId]
    Handler->>Repo: HasPermissionAsync(userId, permissionCode, ministryId)
    Repo-->>Handler: true / false
    alt Autorizado
        Handler-->>Api: context.Succeed()
        Api-->>Client: 200 / 201 / 202 / 204
    else No autorizado
        Handler-->>Api: Sin éxito
        Api-->>Client: 403 Forbidden
    end
```

## 3. Catálogo de Permisos Implementados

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
| `communications:assets:upload` | Communications | Solicitar URLs de subida y confirmar archivos |
| `communications:assets:download` | Communications | Generar URLs temporales de descarga |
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

## 4. Roles Base Sembrados

- **Communications Leader:** Todos los permisos de los módulos `Communications`, `Broadcasting` y `Sermons` (sincronizados de forma idempotente al arranque).
- **Communications Volunteer:** `projects:read`, `assets:read`, `assets:upload`, `assets:download`, `tasks:read`, `tasks:manage`, `broadcasting:lives:read`, `broadcasting:analytics:read`, `sermons:catalog:read`.
