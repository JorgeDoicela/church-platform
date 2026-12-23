# Entorno Local, Configuración y Despliegue

## 1. Infraestructura Local (100% Nativa, sin Docker)

El proyecto opera de forma nativa tanto en desarrollo local como en producción:

- **PostgreSQL 17:** servicio nativo local (puerto configurable en `ConnectionStrings:DefaultConnection`, por ejemplo `5432` o `5433`) con schemas `identity`, `communications`, `broadcasting` y `sermons`.
- **Almacenamiento efímero local:** los archivos de video y audio utilizados para transformación se almacenan en disco (`Storage:RootPath`) y son purgados automáticamente cada hora por el `BackgroundService` `EphemeralStorageCleanupService` cuando superan `Storage:RetentionHours`.
- **Frontend (Angular 21):** no almacena secretos; usa [environment.ts](../../frontend/src/environments/environment.ts) en desarrollo (`http://localhost:5000/api`) y [environment.prod.ts](../../frontend/src/environments/environment.prod.ts) en producción (`/api`).

## 2. Arquitectura de Configuración y Secretos (.NET 10 Nativo)

Toda la configuración del backend sigue el estándar nativo JSON de ASP.NET Core sin archivos `.env`:

- **Base versionada en Git:** [appsettings.json](../../backend/src/ChurchPlatform.Api/appsettings.json) es el único archivo `appsettings` del repositorio y define únicamente la estructura y valores por defecto no sensibles (`ConnectionStrings:DefaultConnection` y `Jwt:SecretKey` vacíos).
- **Desarrollo local:** los secretos y parámetros propios de la máquina se configuran mediante `dotnet user-secrets` (`--project backend/src/ChurchPlatform.Api`), almacenados en formato JSON fuera del repositorio y cargados automáticamente tanto en `dotnet run` como en `dotnet ef`.
- **Producción / Staging (AWS Lightsail):** [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) carga `/etc/church_platform/appsettings.{EnvironmentName}.json` (ruta personalizable mediante `CHURCH_PLATFORM_CONFIG_FILE`, dueño `root:churchapp` con permisos `640`, fuera de `/opt/church_platform/backend` para no verse afectado por `rsync --delete`), usando como plantilla [appsettings.Production.example.json](../../deploy/lightsail/appsettings.Production.example.json). Se preserva la precedencia oficial de ASP.NET Core: `appsettings.json` < `user-secrets` / JSON externo < variables de entorno < argumentos CLI.
- **Validación *fail-fast*:** [DependencyInjection.cs](../../backend/src/ChurchPlatform.Infrastructure/DependencyInjection.cs) valida al iniciar que `ConnectionStrings:DefaultConnection` y `Jwt:SecretKey` (mínimo 32 caracteres y sin placeholders) estén configurados antes de levantar la API.

| Clave de configuración (`appsettings.json`) | Tipo | Valor por defecto | Obligatoria | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `ConnectionStrings:DefaultConnection` | `string` | — | Sí | Cadena de conexión Npgsql hacia PostgreSQL 17 (`Host`, `Port`, `Database`, `Username`, `Password`). |
| `Cors:AllowedOrigins` | `string[]` | `["http://localhost:4200"]` | No | Orígenes permitidos por la política CORS `FrontendPolicy`. |
| `Jwt:Issuer` | `string` | `ChurchPlatform.Api` | Sí | Emisor válido para tokens JWT. |
| `Jwt:Audience` | `string` | `ChurchPlatform.Web` | Sí | Audiencia válida para tokens JWT. |
| `Jwt:SecretKey` | `string` | — | Sí | Llave simétrica mínima de 32 caracteres para firma HMAC-SHA256. |
| `Jwt:AccessTokenMinutes` | `int` | `60` | No | Vigencia en minutos del Access Token. |
| `WebAuthn:RpId` | `string` | `localhost` | Sí | Dominio Relying Party de WebAuthn (en producción usar el dominio HTTPS, ej. `ibss.doicela.dev`). |
| `WebAuthn:RpName` | `string` | `Iglesia Bautista Soberano Señor` | No | Nombre legible mostrado en el prompt biométrico del navegador. |
| `WebAuthn:Origins` | `string[]` | `["http://localhost:4200"]` | Sí | Orígenes exactos permitidos para registro y login WebAuthn (en producción `https://...`). |
| `WebAuthn:TimestampDriftTolerance` | `int` | `300000` | No | Tolerancia de deriva temporal en milisegundos para verificaciones FIDO2. |
| `Storage:RootPath` | `string` | `./media-temp/storage` | Sí | Carpeta raíz del almacenamiento efímero local para entradas y salidas de transformación. |
| `Storage:RetentionHours` | `int` | `24` | No | Horas de retención antes de que el job horario elimine archivos temporales. |
| `PublicMedia:RootPath` | `string` | `../../../frontend/public/images/uploads` | Sí | Carpeta raíz persistente donde se guardan las imágenes WebP públicas (en producción `/var/lib/church_platform/uploads`). |
| `PublicMedia:BaseUrlPath` | `string` | `/images/uploads` | Sí | Prefijo URL público con el que Nginx/Frontend sirve las imágenes subidas. |
| `PublicMedia:MaxUploadBytes` | `int` | `10485760` | No | Tamaño máximo de carga de imagen en bytes (10 MiB por defecto). |
| `PublicMedia:MaxWidthPx` | `int` | `1600` | No | Ancho máximo en píxeles al redimensionar y convertir a WebP. |
| `PublicMedia:WebpQuality` | `int` | `82` | No | Calidad de compresión WebP (1-100). |
| `MediaProcessing:FfmpegPath` | `string` | `ffmpeg` | Sí | Ruta o binario de FFmpeg para procesamiento de video y audio. |
| `MediaProcessing:TempDirectory` | `string` | `./media-temp/work` | Sí | Carpeta temporal de trabajo por job (se limpia automáticamente al finalizar). |
| `MediaProcessing:MaxConcurrentJobs` | `int` | `2` | No | Máximo de trabajos FFmpeg simultáneos (acotado entre `1` y `4`). |
| `Database:AutoMigrateOnStartup` | `bool` | `false` | No | Ejecuta `MigrateAsync()` y `DbInitializer.SeedAsync()` al iniciar la API. |
| `Database:SeedInitialCorpus` | `bool` | `true` | No | Ejecuta `DevelopmentCorpusSeeder.SeedAsync()` de forma idempotente al arrancar también en producción para poblar sermones y transmisiones iniciales; puede establecerse en `false` cuando todo el contenido se gestione desde el panel admin. |
| `BootstrapAdmin:Email` | `string` | — | No | Correo del administrador inicial creado durante el bootstrap si no existe. |
| `BootstrapAdmin:Password` | `string` | — | No | Contraseña del administrador inicial; si está vacía no se crea cuenta bootstrap. |
| `YouTubeApi:ApiKey` | `string` | `""` | No | Clave de YouTube Data API v3 para polling automático de espectadores concurrentes durante transmisiones en estado `Live`. |
| `YouTubeApi:PollingIntervalSeconds` | `int` | `180` | No | Intervalo en segundos del worker `BroadcastMetricsSyncBackgroundService` (acotado entre `60` y `900`). |
| `BroadcastingAnalytics:DailySalt` | `string` | `""` | No | Sal secreta utilizada junto a la fecha UTC para derivar `session_hash` anónimo en telemetría web (sin almacenar IPs). |

## 3. Verificación Operativa Local

1. Configurar secretos locales con `dotnet user-secrets`:
   ```bash
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5433;Database=church_platform;Username=<usuario>;Password=<contraseña>" --project backend/src/ChurchPlatform.Api
   dotnet user-secrets set "Jwt:SecretKey" "<clave-aleatoria-minimo-32-caracteres>" --project backend/src/ChurchPlatform.Api
   ```
2. Aplicar migraciones EF Core contra PostgreSQL 17:
   ```bash
   dotnet ef database update --project backend/src/ChurchPlatform.Infrastructure --startup-project backend/src/ChurchPlatform.Api
   ```
3. Iniciar Backend: `dotnet run --project backend/src/ChurchPlatform.Api` y verificar `GET http://localhost:5000/health` (debe responder `200 Healthy`).
4. Iniciar Frontend: `npm --prefix frontend start` y abrir `http://localhost:4200`.

## 4. CI/CD y Despliegue en Producción (AWS Lightsail)

- **Integración Continua ([ci.yml](../../.github/workflows/ci.yml)):** En cada `push` o `pull_request` a `main`, compila `backend/ChurchPlatform.sln` en `Release`, ejecuta las pruebas unitarias de dominio (`ChurchPlatform.Domain.UnitTests`) y compila el bundle de producción de Angular (`npm run build`).
- **Despliegue ([deploy-lightsail.yml](../../.github/workflows/deploy-lightsail.yml)):** Publica `ChurchPlatform.Api` (`linux-x64`, `--no-self-contained`) y el frontend en producción hacia la instancia Lightsail mediante `rsync`. Sincroniza las imágenes semilla de `/images/uploads/` hacia `/var/lib/church_platform/uploads/` sin `--delete` (`--ignore-existing`) preservando las subidas existentes de producción, reinicia los servicios y valida `/health`, `/api/public/sermons/featured` y `/api/public/broadcasts/active`.
- **Servicio systemd ([church_platform_api.service](../../deploy/lightsail/church_platform_api.service)):** Ejecuta `/opt/church_platform/backend/ChurchPlatform.Api.dll` bajo el usuario `churchapp` con `ASPNETCORE_ENVIRONMENT=Production`, `ASPNETCORE_URLS=http://127.0.0.1:5000`, dependencia sobre `postgresql.service`, lectura de configuración desde `/etc/church_platform/appsettings.Production.json` y escritura habilitada en `/var/lib/church_platform/media-temp` y `/var/lib/church_platform/uploads`.
- **Reverse Proxy Nginx ([nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf)):** Sirve el frontend estático desde `/var/www/church_platform`, sirve `/images/uploads/` directamente desde `/var/lib/church_platform/uploads/` mediante `location ^~ /images/uploads/` (sobreviviendo a futuros `rsync --delete` del frontend), permite subidas de hasta `2G` (`client_max_body_size 2G`) y reenvía `/api/` y `/health` a `http://127.0.0.1:5000` sin buffering de peticiones (`proxy_request_buffering off`).

### 4.1 Configuración Inicial / Migración en el Servidor Linux

1. Crear `/etc/church_platform/appsettings.Production.json` basado en [appsettings.Production.example.json](../../deploy/lightsail/appsettings.Production.example.json) (con `Database:AutoMigrateOnStartup: true` y `PublicMedia:RootPath: /var/lib/church_platform/uploads`) con permisos restringidos (`chown root:churchapp` y `chmod 640`).
2. Crear `/var/lib/church_platform/uploads` con dueño `churchapp:www-data` y permisos `750` (o `g+rX`) para que la API escriba y Nginx sirva los archivos WebP.
3. Asegurar que `/etc/systemd/system/church_platform_api.service` coincida con [church_platform_api.service](../../deploy/lightsail/church_platform_api.service) (incluyendo `/var/lib/church_platform/uploads` en `ReadWritePaths` y sin `EnvironmentFile=/etc/church_platform/api.env`).
4. Recargar `systemd`, validar Nginx y reiniciar servicios: `sudo systemctl daemon-reload && sudo systemctl restart church_platform_api && sudo nginx -t && sudo systemctl reload nginx`.
5. Verificar salud y endpoints públicos: `curl -fsS http://127.0.0.1:5000/health`, `/api/public/sermons/featured?recentCount=3` y `/api/public/broadcasts/active`.
