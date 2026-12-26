# Modelo de Datos PostgreSQL

La persistencia se gestiona mediante EF Core 10 y `Npgsql.EntityFrameworkCore.PostgreSQL` con un único [ApplicationDbContext.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/ApplicationDbContext.cs) y **5 schemas PostgreSQL separados por dominio** (18 tablas en total):

- `identity` (8 tablas): usuarios, ministerios, roles, permisos, asignaciones contextuales, Passkeys FIDO2 y tokens de restablecimiento de contraseña.
- `communications` (2 tablas): proyectos de coordinación y tareas del equipo.
- `broadcasting` (5 tablas): transmisiones en vivo, enlaces multiplataforma, snapshots de métricas, eventos anónimos de telemetría y peticiones de oración.
- `sermons` (2 tablas): series bíblicas y catálogo curado de sermones.
- `schedules` (1 tabla): horarios semanales de cultos y reuniones de la iglesia.

> [!IMPORTANT]
> **Convención física en PostgreSQL:** los nombres de **schemas y tablas** están en `snake_case` (definidos explícitamente mediante `ToTable("...", "schema")`), pero EF Core no usa `EFCore.NamingConventions` ni `.HasColumnName(...)`, por lo que **todas las columnas físicas en PostgreSQL se crean en `PascalCase`** (por ejemplo, `"Id"`, `"MinistryId"`, `"CreatedAtUtc"`, `"TagsJson"`). En consultas SQL directas contra PostgreSQL, los nombres de columna deben citarse con comillas dobles.

> [!NOTE]
> **Columnas de auditoría (`AuditableEntity`):** las entidades auditables (`users`, `ministries`, `roles`, `user_passkeys`, `password_reset_tokens`, `media_projects`, `coordination_tasks`, `live_broadcasts`, `broadcast_prayer_requests`, `sermon_series`, `sermons` y `service_schedules`) incluyen automáticamente las columnas `CreatedAtUtc` (`timestamptz`), `CreatedBy` (`uuid`, nullable), `UpdatedAtUtc` (`timestamptz`, nullable) y `UpdatedBy` (`uuid`, nullable), gestionadas por `ApplicationDbContext.SaveChangesAsync`.

---

## 1. Diagramas Entidad-Relación

### 1.1 Schemas `identity` y `communications`

```mermaid
erDiagram
    USERS ||--o{ USER_MINISTRY_ROLES : "has"
    USERS ||--o{ USER_PASSKEYS : "registers"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests"
    ROLES ||--o{ USER_MINISTRY_ROLES : "assigned_in"
    MINISTRIES ||--o{ USER_MINISTRY_ROLES : "scopes"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "included_in"

    MEDIA_PROJECTS ||--o{ COORDINATION_TASKS : "groups"

    USERS {
        uuid Id PK
        varchar Email UK
        varchar Username UK
        varchar FullName
        varchar PasswordHash
        boolean IsActive
        boolean IsSuperAdmin
    }

    MINISTRIES {
        uuid Id PK
        varchar Code UK
        varchar Name
        varchar Description
        boolean IsActive
    }

    ROLES {
        uuid Id PK
        varchar Name UK
        varchar Description
        boolean IsSystemRole
    }

    PERMISSIONS {
        uuid Id PK
        varchar Code UK
        varchar Module
        varchar Description
    }

    ROLE_PERMISSIONS {
        uuid RoleId PK
        uuid PermissionId PK
    }

    USER_MINISTRY_ROLES {
        uuid Id PK
        uuid UserId FK
        uuid RoleId FK
        uuid MinistryId FK
    }

    USER_PASSKEYS {
        uuid Id PK
        uuid UserId FK
        bytea CredentialId UK
        bytea PublicKey
        bytea UserHandle
        bigint SignCount
        uuid AaGuid
        varchar CredType
        varchar DeviceName
        varchar Transports
        boolean IsBackedUp
        timestamptz LastUsedAtUtc
    }

    PASSWORD_RESET_TOKENS {
        uuid Id PK
        uuid UserId FK
        varchar TokenHash UK
        timestamptz ExpiresAtUtc
        timestamptz UsedAtUtc
        timestamptz RevokedAtUtc
        varchar RequestedFromIp
    }

    MEDIA_PROJECTS {
        uuid Id PK
        uuid MinistryId
        varchar Name
        varchar Description
        timestamptz EventDateUtc
        boolean IsArchived
    }

    COORDINATION_TASKS {
        uuid Id PK
        uuid MinistryId
        uuid MediaProjectId FK
        varchar Title
        varchar Description
        varchar Status
        varchar Priority
        uuid AssignedUserId
        timestamptz DueDateUtc
    }
```

### 1.2 Schemas `broadcasting` y `sermons`

```mermaid
erDiagram
    LIVE_BROADCASTS ||--o{ BROADCAST_PLATFORM_LINKS : "streams_on"
    LIVE_BROADCASTS ||--o{ BROADCAST_METRIC_SNAPSHOTS : "records"
    LIVE_BROADCASTS ||--o{ BROADCAST_ENGAGEMENT_EVENTS : "tracks"
    LIVE_BROADCASTS ||--o{ BROADCAST_PRAYER_REQUESTS : "receives"

    SERMON_SERIES ||--o{ SERMONS : "groups"

    LIVE_BROADCASTS {
        uuid Id PK
        uuid MinistryId
        uuid MediaProjectId
        varchar Slug UK
        varchar Title
        varchar Description
        varchar SpeakerName
        varchar SeriesName
        varchar ScriptureReference
        varchar SermonNotesMarkdown
        varchar ThumbnailUrl
        varchar Status
        boolean IsFeatured
        boolean PrayerRequestsEnabled
        timestamptz ScheduledStartUtc
        timestamptz ActualStartUtc
        timestamptz EndedAtUtc
        jsonb ChaptersJson
        jsonb CtasJson
    }

    BROADCAST_PLATFORM_LINKS {
        uuid Id PK
        uuid BroadcastId FK
        varchar Platform
        varchar OriginalUrl
        varchar EmbedUrl
        varchar ExternalVideoId
        boolean SupportsEmbed
        boolean IsPrimary
        boolean ChatEnabled
        int DisplayOrder
        boolean IsActive
    }

    BROADCAST_METRIC_SNAPSHOTS {
        uuid Id PK
        uuid BroadcastId FK
        varchar Platform
        varchar Source
        int ConcurrentViewers
        int TotalViews
        int LikesCount
        int CommentsCount
        int SharesCount
        timestamptz CapturedAtUtc
    }

    BROADCAST_ENGAGEMENT_EVENTS {
        uuid Id PK
        uuid BroadcastId FK
        varchar EventType
        varchar Platform
        varchar SessionHash
        varchar DeviceType
        varchar UtmSource
        varchar UtmCampaign
        varchar ReferrerHost
        jsonb MetadataJson
        timestamptz OccurredAtUtc
    }

    BROADCAST_PRAYER_REQUESTS {
        uuid Id PK
        uuid BroadcastId FK
        varchar RequesterName
        varchar RequestText
        varchar ContactInfo
        boolean IsAnonymous
        varchar Status
        uuid ReviewedByUserId
        timestamptz ReviewedAtUtc
        timestamptz CreatedAtUtc
    }

    SERMON_SERIES {
        uuid Id PK
        uuid MinistryId
        varchar Slug UK
        varchar Title
        varchar Description
        varchar ScriptureRange
        varchar CoverImageUrl
        varchar Status
        int DisplayOrder
    }

    SERMONS {
        uuid Id PK
        uuid MinistryId
        uuid SeriesId FK
        uuid LiveBroadcastId
        varchar Slug UK
        varchar Title
        varchar Summary
        varchar SpeakerName
        varchar SpeakerRole
        date PreachedOn
        varchar ScriptureReference
        varchar BibleBook
        varchar VideoPlatform
        varchar VideoUrl
        varchar VideoEmbedUrl
        varchar AudioUrl
        varchar ThumbnailUrl
        varchar StudyGuideUrl
        varchar KeyQuote
        varchar NotesMarkdown
        jsonb TagsJson
        int DurationSeconds
        varchar Status
        boolean IsFeatured
        timestamptz PublishedAtUtc
        bigint ViewCount
    }
```

---

## 2. Diccionario de Tablas e Índices

### 2.1 Schema `identity`

Configurado en [IdentityConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/IdentityConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK |
| :--- | :--- | :--- | :--- |
| `identity.users` | `Id` (`uuid`) | `UNIQUE (Email)`, `UNIQUE (Username)` | `Cascade` hacia `user_ministry_roles`, `user_passkeys` y `password_reset_tokens` |
| `identity.ministries` | `Id` (`uuid`) | `UNIQUE (Code)` | `Restrict` desde `user_ministry_roles` |
| `identity.roles` | `Id` (`uuid`) | `UNIQUE (Name)` | `Restrict` desde `user_ministry_roles`; `Cascade` hacia `role_permissions` |
| `identity.permissions` | `Id` (`uuid`) | `UNIQUE (Code)` | `Cascade` desde `role_permissions` |
| `identity.role_permissions` | `(RoleId, PermissionId)` | PK compuesta | `Cascade` desde `roles` y `permissions` |
| `identity.user_ministry_roles` | `Id` (`uuid`) | `UNIQUE (UserId, RoleId, MinistryId)` | `Cascade` desde `users`; `Restrict` desde `roles` y `ministries` |
| `identity.user_passkeys` | `Id` (`uuid`) | `UNIQUE (CredentialId)`, `(UserId)`, `(UserHandle)` | `Cascade` desde `users` |
| `identity.password_reset_tokens` | `Id` (`uuid`) | `UNIQUE (TokenHash)`, `(UserId)`, `(ExpiresAtUtc)` | `Cascade` desde `users` |

### 2.2 Schema `communications`

Configurado en [CommunicationsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/CommunicationsConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `communications.media_projects` | `Id` (`uuid`) | `(MinistryId, IsArchived)` | `SetNull` en `coordination_tasks` |
| `communications.coordination_tasks` | `Id` (`uuid`) | `(MinistryId, Status)`, `(MinistryId, MediaProjectId)` | `SetNull` desde `media_projects`; `Status` y `Priority` como `varchar(32)` |

### 2.3 Schema `broadcasting`

Configurado en [BroadcastingConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/BroadcastingConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `broadcasting.live_broadcasts` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(Status, ScheduledStartUtc)`, `(Status, EndedAtUtc)`, `(MinistryId, Status, CreatedAtUtc)` | `Cascade` hacia enlaces, snapshots, eventos y oraciones; `ChaptersJson` y `CtasJson` en `jsonb` |
| `broadcasting.broadcast_platform_links` | `Id` (`uuid`) | `UNIQUE (BroadcastId, Platform)`, `(BroadcastId, DisplayOrder)` | `Cascade` desde `live_broadcasts` |
| `broadcasting.broadcast_metric_snapshots` | `Id` (`uuid`) | `(BroadcastId, Platform, CapturedAtUtc)`, `(BroadcastId, CapturedAtUtc)` | `Cascade` desde `live_broadcasts`; `Platform` y `Source` como `varchar(32)` |
| `broadcasting.broadcast_engagement_events` | `Id` (`uuid`) | `(BroadcastId, EventType, OccurredAtUtc)`, `(BroadcastId, OccurredAtUtc)`, `(BroadcastId, SessionHash)` | `Cascade` desde `live_broadcasts`; `MetadataJson` en `jsonb`; `SessionHash` `varchar(64)` |
| `broadcasting.broadcast_prayer_requests` | `Id` (`uuid`) | `(BroadcastId, Status, CreatedAtUtc)` | `Cascade` desde `live_broadcasts`; `Status` `varchar(24)` |

### 2.4 Schema `sermons`

Configurado en [SermonsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/SermonsConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `sermons.sermon_series` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(MinistryId, Status, DisplayOrder)` | `SetNull` hacia `sermons.SeriesId`; `Status` `varchar(24)` |
| `sermons.sermons` | `Id` (`uuid`) | `UNIQUE (Slug)`, `(Status, PreachedOn)`, `(MinistryId, Status, PreachedOn)`, `(SeriesId, Status, PreachedOn)`, `(Status, IsFeatured)`, `GIN (TagsJson)` | `SetNull` desde `sermon_series`; `TagsJson` en `jsonb`; `NotesMarkdown` hasta `24000` chars |

### 2.5 Schema `schedules`

Configurado en [SchedulesConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/SchedulesConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK / Notas |
| :--- | :--- | :--- | :--- |
| `schedules.service_schedules` | `Id` (`uuid`) | `(MinistryId, IsActive, DisplayOrder, DayOfWeek, StartTime)`, `(IsActive, DisplayOrder, DayOfWeek, StartTime)` | `DayOfWeek` (`int` 0-6), `StartTime`/`EndTime` (`time`), `Modality` (`varchar(24)`: `InPerson`, `Online`, `Hybrid`), `AuditableEntity` |

---

## 3. Historial de Migraciones EF Core

Ubicadas en [backend/src/ChurchPlatform.Infrastructure/Persistence/Migrations](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Migrations):

| Orden | Migración | Alcance |
| :--- | :--- | :--- |
| 1 | `20261212044325_InitialSchema` | Creación inicial de schemas `identity` (sin passkeys) y `communications`. |
| 2 | `20261217043050_AddUserPasskeys` | Tabla `identity.user_passkeys` e índices para WebAuthn/FIDO2. |
| 3 | `20261217205300_AddBroadcastingCore` | Schema `broadcasting` con `live_broadcasts` y `broadcast_platform_links`. |
| 4 | `20261217210846_AddBroadcastingAnalytics` | Tablas `broadcast_metric_snapshots` y `broadcast_engagement_events`. |
| 5 | `20261217211529_AddBroadcastingPrayers` | Tabla `broadcast_prayer_requests`. |
| 6 | `20261218171611_AddSermonsModule` | Schema `sermons` con `sermon_series` y `sermons`. |
| 7 | `20261224173804_AddSchedulesModule` | Schema `schedules` con tabla `service_schedules` e índices de consulta pública y administrativa. |
| 8 | `20261224174905_AddPasswordResetTokens` | Tabla `identity.password_reset_tokens` e índices (`TokenHash` único, `UserId`, `ExpiresAtUtc`) para restablecimiento de contraseña. |
| 9 | `20261224175243_AddUserUsername` | Columna `Username` (`varchar(100)`) e índice único `IX_users_Username` en `identity.users` con backfill SQL desde `Email`. |
| 10 | `20261226042951_RemoveEphemeralMediaAndAddPerformanceIndexes` | Eliminación de `communications.media_jobs` y `communications.media_assets`; índices GIN en `sermons.TagsJson` y compuestos en `live_broadcasts (Status, EndedAtUtc)`, `broadcast_metric_snapshots (BroadcastId, CapturedAtUtc)` y `broadcast_engagement_events (BroadcastId, OccurredAtUtc)`. |

### Comandos de Generación y Aplicación

```bash
dotnet ef migrations add <NombreMigracion> \
  --project backend/src/ChurchPlatform.Infrastructure \
  --startup-project backend/src/ChurchPlatform.Api \
  --output-dir Persistence/Migrations

dotnet ef database update \
  --project backend/src/ChurchPlatform.Infrastructure \
  --startup-project backend/src/ChurchPlatform.Api
```

## 4. Seeding Idempotente al Arranque

Controlado en [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) bajo la condición `Database:AutoMigrateOnStartup == true || Environment.IsDevelopment()`:

1. **Migración automática (`MigrateAsync`):** solo se ejecuta si `Database:AutoMigrateOnStartup = true` (en `Development` con valor `false` no aplica migraciones automáticamente, únicamente ejecuta los seeders).
2. **[DbInitializer.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DbInitializer.cs):** sincroniza los 21 permisos de `Permissions.All()`, crea el ministerio `communications`, sincroniza los roles base (`Communications Leader` y `Communications Volunteer`) y crea las cuentas de `BootstrapAdmins` (o `BootstrapAdmin`) si se configuraron correo y contraseña. En producción requiere `Database:AutoMigrateOnStartup = true` para ejecutarse.
3. **[DevelopmentCorpusSeeder.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/DevelopmentCorpusSeeder.cs):** se ejecuta en `Development` o en producción cuando `Database:AutoMigrateOnStartup = true` y `Database:SeedInitialCorpus = true`, para poblar de forma idempotente series bíblicas, sermones iniciales, transmisiones de ejemplo y los 7 horarios semanales base de la iglesia si sus tablas están vacías.
