# Entorno Local, Docker Compose y Variables de Configuración

## 1. Servicios de Infraestructura Local

El archivo [docker-compose.yml](../../docker-compose.yml) levanta el único servicio de infraestructura requerido para desarrollo local:

| Servicio | Imagen | Puertos locales | Propósito |
| :--- | :--- | :--- | :--- |
| `postgres` | `postgres:17-alpine` | `5432` | Base de datos relacional (`identity` y `communications`). |

> [!NOTE]
> Los archivos de video y audio utilizados para transformación se almacenan de forma efímera en disco local (`Storage:RootPath`) y son purgados automáticamente cada hora por el `BackgroundService` `EphemeralStorageCleanupService` cuando superan `Storage:RetentionHours`.

## 2. Plantilla de Variables de Entorno

Definidas en [.env.example](../../.env.example). Nunca versionar archivos `.env` con credenciales reales.

| Variable | Tipo | Valor por defecto | Obligatoria | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `POSTGRES_HOST` | `string` | `localhost` | Sí | Host del servidor PostgreSQL. |
| `POSTGRES_PORT` | `int` | `5432` | Sí | Puerto TCP de PostgreSQL. |
| `POSTGRES_DB` | `string` | `church_platform` | Sí | Nombre de la base de datos. |
| `POSTGRES_USER` | `string` | `church_admin` | Sí | Usuario de conexión a PostgreSQL. |
| `POSTGRES_PASSWORD` | `string` | — | Sí | Contraseña del usuario de PostgreSQL. |
| `JWT_ISSUER` | `string` | `ChurchPlatform.Api` | Sí | Emisor válido para tokens JWT. |
| `JWT_AUDIENCE` | `string` | `ChurchPlatform.Web` | Sí | Audiencia válida para tokens JWT. |
| `JWT_SECRET_KEY` | `string` | — | Sí | Llave simétrica mínima de 32 caracteres para firma HMAC-SHA256. |
| `JWT_ACCESS_TOKEN_MINUTES` | `int` | `60` | No | Vigencia en minutos del Access Token. |
| `WebAuthn__RpId` | `string` | `localhost` | Sí | Dominio Relying Party de WebAuthn (en producción usar el dominio HTTPS, ej. `iglesia.org`). |
| `WebAuthn__RpName` | `string` | `Iglesia Bautista Soberano Señor` | No | Nombre legible mostrado en el prompt biométrico del navegador. |
| `WebAuthn__Origins__0` | `string` | `http://localhost:4200` | Sí | Origen exacto permitido para registro y login WebAuthn (en producción `https://...`). |
| `MEDIA_FFMPEG_PATH` | `string` | `ffmpeg` | Sí | Ruta o binario de FFmpeg para procesamiento de video y audio. |
| `MEDIA_TEMP_DIRECTORY` | `string` | `./media-temp` | Sí | Carpeta temporal de trabajo por job (se limpia automáticamente al finalizar). |
| `MEDIA_EPHEMERAL_STORAGE_ROOT` | `string` | `./media-temp/storage` | Sí | Carpeta raíz del almacenamiento efímero local para entradas y salidas de transformación. |
| `MEDIA_RETENTION_HOURS` | `int` | `24` | No | Horas de retención antes de que el job horario elimine archivos temporales. |

## 3. Verificación Operativa

1. Levantar PostgreSQL: `docker compose up -d`
2. Aplicar migraciones EF Core contra PostgreSQL.
3. Iniciar Backend: `dotnet run --project backend/src/ChurchPlatform.Api` y verificar `GET http://localhost:5000/health` (debe responder `200 Healthy`).
4. Iniciar Frontend: `npm --prefix frontend start` y abrir `http://localhost:4200`.
