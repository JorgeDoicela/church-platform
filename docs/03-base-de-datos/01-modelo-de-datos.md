# Modelo de Datos PostgreSQL

La persistencia se gestiona mediante EF Core 10 y `Npgsql.EntityFrameworkCore.PostgreSQL` con un único `ApplicationDbContext` y **schemas PostgreSQL separados por dominio** (`identity`, `communications`, `broadcasting` y `sermons`).

> [!NOTE]
> El schema `broadcasting` aloja las tablas `live_broadcasts`, `broadcast_platform_links`, `broadcast_metric_snapshots`, `broadcast_engagement_events` y `broadcast_prayer_requests`, versionadas mediante las migraciones `AddBroadcastingCore`, `AddBroadcastingAnalytics` y `AddBroadcastingPrayers`.
> El schema `sermons` aloja las tablas `sermon_series` y `sermons`, versionadas mediante la migración `AddSermonsModule` y configuradas en [SermonsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/SermonsConfigurations.cs).

## 1. Diagrama Entidad-Relación

```mermaid
erDiagram
    USERS ||--o{ USER_MINISTRY_ROLES : "has"
    USERS ||--o{ USER_PASSKEYS : "registers"
    ROLES ||--o{ USER_MINISTRY_ROLES : "assigned_in"
    MINISTRIES ||--o{ USER_MINISTRY_ROLES : "scopes"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "included_in"

    MEDIA_PROJECTS ||--o{ MEDIA_ASSETS : "groups"
    MEDIA_PROJECTS ||--o{ COORDINATION_TASKS : "groups"
    MEDIA_ASSETS ||--o{ MEDIA_JOBS : "source_or_output"

    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        varchar password_hash
        boolean is_active
        boolean is_super_admin
    }

    MINISTRIES {
        uuid id PK
        varchar code UK
        varchar name
        boolean is_active
    }

    ROLES {
        uuid id PK
        varchar name UK
        boolean is_system_role
    }

    PERMISSIONS {
        uuid id PK
        varchar code UK
        varchar module
    }

    USER_MINISTRY_ROLES {
        uuid id PK
        uuid user_id FK
        uuid role_id FK
        uuid ministry_id FK
    }

    USER_PASSKEYS {
        uuid id PK
        uuid user_id FK
        bytea credential_id UK
        bytea public_key
        bytea user_handle
        bigint sign_count
        uuid aa_guid
        varchar device_name
        boolean is_backed_up
        timestamptz last_used_at_utc
    }

    MEDIA_PROJECTS {
        uuid id PK
        uuid ministry_id
        varchar name
        timestamptz event_date_utc
        boolean is_archived
    }

    MEDIA_ASSETS {
        uuid id PK
        uuid ministry_id
        uuid media_project_id FK
        varchar file_name
        varchar storage_key UK
        varchar asset_type
        varchar status
        bigint size_bytes
    }

    MEDIA_JOBS {
        uuid id PK
        uuid ministry_id
        uuid media_project_id
        varchar job_type
        varchar status
        int progress_percentage
        uuid source_asset_id FK
        uuid secondary_asset_id FK
        uuid output_asset_id FK
        jsonb parameters_json
    }

    COORDINATION_TASKS {
        uuid id PK
        uuid ministry_id
        uuid media_project_id FK
        varchar title
        varchar status
        varchar priority
        uuid assigned_user_id
        timestamptz due_date_utc
    }
```

## 2. Diccionario de Tablas e Índices

### Schema `identity`

Configurado en [IdentityConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/IdentityConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK |
| :--- | :--- | :--- | :--- |
| `identity.users` | `id` (`uuid`) | `UNIQUE (email)` | `Cascade` hacia `user_ministry_roles` |
| `identity.ministries` | `id` (`uuid`) | `UNIQUE (code)` | `Restrict` desde `user_ministry_roles` |
| `identity.roles` | `id` (`uuid`) | `UNIQUE (name)` | `Restrict` desde `user_ministry_roles`; `Cascade` hacia `role_permissions` |
| `identity.permissions` | `id` (`uuid`) | `UNIQUE (code)` | `Cascade` desde `role_permissions` |
| `identity.role_permissions` | `(role_id, permission_id)` | PK compuesta | `Cascade` |
| `identity.user_ministry_roles` | `id` (`uuid`) | `UNIQUE (user_id, role_id, ministry_id)` | `Cascade` desde `users`; `Restrict` desde `roles` y `ministries` |
| `identity.user_passkeys` | `id` (`uuid`) | `UNIQUE (credential_id)`, `(user_id)`, `(user_handle)` | `Cascade` desde `users` |

### Schema `communications`

Configurado en [CommunicationsConfigurations.cs](../../backend/src/ChurchPlatform.Infrastructure/Persistence/Configurations/CommunicationsConfigurations.cs).

| Tabla | Llave primaria | Índices relevantes | Política de borrado FK |
| :--- | :--- | :--- | :--- |
| `communications.media_projects` | `id` (`uuid`) | `(ministry_id, is_archived)` | `SetNull` en `media_assets` y `coordination_tasks` |
| `communications.media_assets` | `id` (`uuid`) | `UNIQUE (storage_key)`, `(ministry_id, media_project_id, asset_type)` | `Restrict` desde `media_jobs` (`source_asset_id`, `secondary_asset_id`); `SetNull` desde `output_asset_id` |
| `communications.media_jobs` | `id` (`uuid`) | `(ministry_id, status, created_at_utc)`, `(ministry_id, media_project_id)` | `parameters_json` almacenado en columna `jsonb` |
| `communications.coordination_tasks` | `id` (`uuid`) | `(ministry_id, status)`, `(ministry_id, media_project_id)` | `SetNull` desde `media_projects` |

## 3. Generación y Aplicación de Migraciones

```bash
dotnet ef migrations add InitialSchema \
  --project backend/src/ChurchPlatform.Infrastructure \
  --startup-project backend/src/ChurchPlatform.Api \
  --output-dir Persistence/Migrations

dotnet ef database update \
  --project backend/src/ChurchPlatform.Infrastructure \
  --startup-project backend/src/ChurchPlatform.Api
```
