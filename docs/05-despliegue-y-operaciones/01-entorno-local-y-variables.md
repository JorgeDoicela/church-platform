# Entorno Local, Configuración, Pruebas y Despliegue

## 1. Infraestructura Local (100% Nativa, sin Docker)

El proyecto opera de forma nativa tanto en desarrollo local como en producción:

- **PostgreSQL 17:** servicio nativo local (puerto configurable en `ConnectionStrings:DefaultConnection`, por ejemplo `5432` o `5433`) con schemas `identity`, `communications`, `broadcasting`, `sermons` y `schedules`.
- **Almacenamiento público de imágenes WebP:** las portadas cargadas desde el panel administrativo se convierten con `cwebp` (paquete `webp`, `<= 10 MiB`, lectura por streaming acotada y directorio temporal `PublicMedia:RootPath/.tmp` en el mismo filesystem para movimiento atómico) y se almacenan de forma persistente en `PublicMedia:RootPath` (en local apunta a `frontend/public/images/uploads`; en producción a `/var/lib/church_platform/uploads`).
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
| `Email:PublicAppBaseUrl` | `string` | `http://localhost:4200` | Sí (prod) | URL pública base usada para construir los enlaces de restablecimiento de contraseña. |
| `Email:TokenExpirationMinutes` | `int` | `30` | No | Vigencia en minutos de los tokens de restablecimiento de contraseña. |
| `Email:FromAddress` | `string` | `no-reply@iglesiasoberanosenor.org` | Sí (prod) | Dirección remitente para correos transaccionales SMTP. |
| `Email:FromName` | `string` | `Iglesia Bautista Soberano Señor` | No | Nombre visible del remitente SMTP. |
| `Email:SmtpHost` | `string` | `""` | Sí (prod) | Servidor SMTP para envío de correos de recuperación. |
| `Email:SmtpPort` | `int` | `587` | No | Puerto SMTP. |
| `Email:EnableSsl` | `bool` | `true` | No | Habilita STARTTLS/SSL en la conexión SMTP. |
| `Email:Username` | `string` | `""` | Sí (prod) | Usuario de autenticación SMTP. |
| `Email:Password` | `string` | `""` | Sí (prod) | Contraseña de autenticación SMTP. |
| `WebAuthn:RpId` | `string` | `localhost` | Sí | Dominio Relying Party de WebAuthn (en producción usar el dominio HTTPS, ej. `ibss-ec.com`). |
| `WebAuthn:RpName` | `string` | `Iglesia Bautista Soberano Señor` | No | Nombre legible mostrado en el prompt biométrico del navegador. |
| `WebAuthn:Origins` | `string[]` | `["http://localhost:4200"]` | Sí | Orígenes exactos permitidos para registro y login WebAuthn (en producción `https://...`). |
| `WebAuthn:TimestampDriftTolerance` | `int` | `300000` | No | Tolerancia de deriva temporal en milisegundos para verificaciones FIDO2. |
| `PublicMedia:RootPath` | `string` | `../../../frontend/public/images/uploads` | Sí | Carpeta raíz persistente donde se guardan las imágenes WebP públicas (en producción `/var/lib/church_platform/uploads`). |
| `PublicMedia:BaseUrlPath` | `string` | `/images/uploads` | Sí | Prefijo URL público con el que Nginx/Frontend sirve las imágenes subidas. |
| `PublicMedia:MaxUploadBytes` | `long` | `10485760` | No | Tamaño máximo de carga de imagen en bytes (10 MiB por defecto). |
| `PublicMedia:MaxWidthPx` | `int` | `1600` | No | Ancho máximo en píxeles al redimensionar y convertir a WebP (acotado internamente entre `320` y `3840`). |
| `PublicMedia:WebpQuality` | `int` | `82` | No | Calidad de compresión WebP (acotada entre 50 y 95 en servicio). |
| `PublicMedia:CwebpPath` | `string` | `cwebp` | Sí | Ruta o binario `cwebp` (paquete `webp`) para conversión de portadas públicas a WebP. |
| `Database:AutoMigrateOnStartup` | `bool` | `false` | No | Ejecuta `MigrateAsync()` al iniciar y habilita el bloque de seeding en entornos no `Development`. En `Development`, si es `false`, no corre `MigrateAsync()` pero sí corren los seeders. |
| `Database:SeedInitialCorpus` | `bool` | `true` | No | Ejecuta `DevelopmentCorpusSeeder.SeedAsync()` de forma idempotente para poblar sermones y transmisiones iniciales; en producción requiere `Database:AutoMigrateOnStartup = true` para ejecutarse. Puede establecerse en `false` cuando todo el contenido se gestione desde el panel admin. |
| `BootstrapAdmins` | `object[]` | `[]` | No | Lista de cuentas superadministradoras iniciales (`Email`, `Password`, `FullName`, `Username`). Reemplaza al formato legado `BootstrapAdmin`. |
| `BootstrapAdmin:Email` | `string` | — | No | Formato legado: correo del administrador inicial creado durante el bootstrap si no existe. |
| `BootstrapAdmin:Password` | `string` | — | No | Contraseña del administrador inicial; si está vacía no se crea cuenta bootstrap. |
| `YouTubeApi:ApiKey` | `string` | `""` | No | Clave de YouTube Data API v3 para polling automático de espectadores concurrentes durante transmisiones en estado `Live`. |
| `YouTubeApi:PollingIntervalSeconds` | `int` | `180` | No | Intervalo en segundos del worker `BroadcastMetricsSyncBackgroundService` (acotado entre `60` y `900`). |
| `BroadcastingAnalytics:DailySalt` | `string` | `""` | No | Sal secreta utilizada junto a la fecha UTC para derivar `session_hash` anónimo en telemetría web (sin almacenar IPs). |

## 3. Verificación Operativa Local y Pruebas

1. Configurar secretos locales con `dotnet user-secrets`:
   ```bash
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5433;Database=church_platform;Username=<usuario>;Password=<contraseña>" --project backend/src/ChurchPlatform.Api
   dotnet user-secrets set "Jwt:SecretKey" "<clave-aleatoria-minimo-32-caracteres>" --project backend/src/ChurchPlatform.Api
   ```
2. Aplicar migraciones EF Core contra PostgreSQL 17:
   ```bash
   dotnet ef database update --project backend/src/ChurchPlatform.Infrastructure --startup-project backend/src/ChurchPlatform.Api
   ```
3. Ejecutar suites de pruebas automatizadas:
   - **Backend (xUnit):** `dotnet test backend/ChurchPlatform.sln` (6 suites: `UserPasskeyTests`, `PasswordResetDomainTests`, `CommunicationsDomainTests`, `BroadcastingDomainTests`, `SermonsDomainTests` y `SchedulesDomainTests`).
   - **Frontend (Vitest):** `npm --prefix frontend test` (10 suites: `passkey-enrollment-prompt.component.spec.ts`, `top-navbar.component.spec.ts`, `login.page.spec.ts`, `forgot-password.page.spec.ts`, `reset-password.page.spec.ts`, `live-helpers.util.spec.ts`, `sermon-format.util.spec.ts`, `visit-schedule.util.spec.ts`, `visit-map-3d.landmarks.spec.ts` y `public-schedule.utils.spec.ts`).
4. Iniciar Backend: `dotnet run --project backend/src/ChurchPlatform.Api` y verificar `GET http://localhost:5000/health` (debe responder `200 Healthy`).
5. Iniciar Frontend: `npm --prefix frontend start` y abrir `http://localhost:4200`.

## 4. Utilidades Operativas del Repositorio

### 4.1 Conversión Recursiva de Imágenes a WebP ([scripts/convert-to-webp.mjs](../../scripts/convert-to-webp.mjs))

Script Node.js sin dependencias npm externas que invoca FFmpeg (`libwebp`, `compression_level 6`) para optimizar imágenes estáticas (`.png`, `.jpg`, `.jpeg`, `.bmp`, `.tif`, `.tiff`) a `.webp`:

```bash
npm --prefix frontend run images:webp
# o con opciones personalizadas:
node scripts/convert-to-webp.mjs --dir frontend/public/images --quality 82 --dry-run
```

| Opción | Valor por defecto | Descripción |
| :--- | :--- | :--- |
| `--dir <ruta>` | `frontend/public/images` | Directorio raíz a recorrer recursivamente. |
| `--quality <0-100>` | `82` | Calidad de compresión WebP. |
| `--lossless` | `false` | Activa compresión sin pérdida (recomendado solo para gráficos/iconos). |
| `--force` | `false` | Reconvierte aunque ya exista un `.webp` más reciente que el original. |
| `--delete-originals` | `false` | Elimina los archivos originales tras una conversión exitosa. |
| `--dry-run` | `false` | Simula la ejecución mostrando los archivos que se procesarían sin modificar el disco. |

## 5. CI/CD y Despliegue en Producción (AWS Lightsail)

- **Integración Continua ([ci.yml](../../.github/workflows/ci.yml)):** En cada `push` o `pull_request` a `main`, compila `backend/ChurchPlatform.sln` en `Release`, ejecuta las pruebas unitarias de dominio (`ChurchPlatform.Domain.UnitTests`), compila el bundle de producción de Angular (`npm run build`) y ejecuta las pruebas unitarias de frontend (`npx ng test --watch=false`).
- **Despliegue ([deploy-lightsail.yml](../../.github/workflows/deploy-lightsail.yml)):** Se ejecuta en `push` a `main` o manualmente (`workflow_dispatch`) con control de concurrencia (`deploy-lightsail-production`). Requiere los secretos de GitHub Actions `LIGHTSAIL_HOST`, `LIGHTSAIL_USER` y `LIGHTSAIL_SSH_KEY`:
  - Publica `ChurchPlatform.Api` (`linux-x64`, `--no-self-contained`) y compila el frontend en configuración `production`.
  - Sincroniza artefactos vía `rsync` con verificación de host SSH (`StrictHostKeyChecking=yes`).
  - Copia imágenes semilla de `/images/uploads/` hacia `/var/lib/church_platform/uploads/` con `--ignore-existing` (sin `--delete`) para preservar las subidas existentes de producción, y aplica `chown -R churchapp:www-data`, `chmod -R g+rX` y `chmod g+s` para heredar permisos de lectura para Nginx.
  - Reinicia `church_platform_api`, valida `nginx -t`, recarga `nginx` y verifica `GET /health`, `/api/public/sermons/featured?recentCount=3` y `/api/public/broadcasts/active`.
- **Servicio systemd ([church_platform_api.service](../../deploy/lightsail/church_platform_api.service)):** Ejecuta `/opt/church_platform/backend/ChurchPlatform.Api.dll` bajo el usuario `churchapp` (`SupplementaryGroups=www-data`, `UMask=0027`) con `ASPNETCORE_ENVIRONMENT=Production`, `ASPNETCORE_URLS=http://127.0.0.1:5000`, perfil de GC de bajo consumo (`DOTNET_gcServer=0`, `DOTNET_GCConserveMemory=9`, `DOTNET_GCHeapHardLimit=0x10000000` = 256 MiB), dependencia sobre `postgresql.service`, cuotas de recursos (`CPUQuota=75%`, `MemoryHigh=320M`, `MemoryMax=480M`, `TimeoutStopSec=60`, `LimitNOFILE=65536`), hardening (`NoNewPrivileges=true`, `PrivateTmp=true`, `ProtectSystem=strict`, `ProtectHome=true`, `ProtectKernelTunables=true`, `ProtectControlGroups=true`, `RestrictSUIDSGID=true`, `LockPersonality=true`), lectura de configuración desde `/etc/church_platform/appsettings.Production.json` y escritura restringida a `/var/lib/church_platform/uploads`.
- **Caché HTTP acotada en API:** `OutputCache` en [Program.cs](../../backend/src/ChurchPlatform.Api/Program.cs) opera con `SizeLimit = 16 MiB` y `MaximumBodySize = 512 KiB` para prevenir crecimiento no acotado de RAM en el VPS.
- **Reverse Proxy Nginx ([nginx-church_platform.conf](../../deploy/lightsail/nginx-church_platform.conf)):**
  - Redirige HTTP (`80`) a HTTPS (`443`, `http2 on`, TLS 1.2/1.3, `server_tokens off`, `ssl_session_cache shared:SSL:10m`).
  - Habilita compresión `gzip` (`comp_level 5`) para JSON, JS (`text/javascript` y `application/javascript`), CSS y SVG.
  - Sirve el frontend estático desde `/var/www/church_platform` con caché `no-cache` para `index.html`, caché `public, immutable` de 1 año para bundles y assets con hash, caché `public` de 7 días para `location ^~ /assets/maplibre/` (con MIME `text/javascript` para `maplibre-gl-worker.mjs` y estilos `maplibre-gl.css`), y fallback SPA (`/index.html`).
  - Sirve `/images/uploads/` directamente desde `/var/lib/church_platform/uploads/` mediante `location ^~ /images/uploads/` con caché inmutable de 30 días preservando las cabeceras de seguridad.
  - Limita el cuerpo de peticiones a `15m` (`client_max_body_size 15m`) y reenvía `location ^~ /api/` y `location = /health` a `http://127.0.0.1:5000` (timeouts de `60s`).
  - Aplica cabeceras de seguridad en todos los bloques: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y `Content-Security-Policy` con allowlist explícita (`worker-src 'self' blob:`, `connect-src` para OpenFreeMap y Overture Maps, e imágenes/iframes para Google Maps, YouTube, Facebook, TikTok y Vimeo).

### 5.1 Configuración Inicial / Migración en el Servidor Linux

1. Crear `/etc/church_platform/appsettings.Production.json` basado en [appsettings.Production.example.json](../../deploy/lightsail/appsettings.Production.example.json) (con `Database:AutoMigrateOnStartup: true` y `PublicMedia:RootPath: /var/lib/church_platform/uploads`) con permisos restringidos (`chown root:churchapp` y `chmod 640`).
2. Crear `/var/lib/church_platform/uploads` con dueño `churchapp:www-data`, permisos `750` (`g+rX`) y bit setgid (`chmod g+s`) para que la API escriba y Nginx sirva los archivos WebP.
3. Asegurar que `/etc/systemd/system/church_platform_api.service` coincida con [church_platform_api.service](../../deploy/lightsail/church_platform_api.service) (incluyendo `/var/lib/church_platform/uploads` en `ReadWritePaths`).
4. Recargar `systemd`, validar Nginx y reiniciar servicios: `sudo systemctl daemon-reload && sudo systemctl restart church_platform_api && sudo nginx -t && sudo systemctl reload nginx`.
5. Verificar salud y endpoints públicos: `curl -fsS http://127.0.0.1:5000/health`, `/api/public/sermons/featured?recentCount=3` y `/api/public/broadcasts/active`.

### 5.2 Perfil de Bajo Consumo en VPS Lightsail (1 GB RAM)

Para permitir la convivencia prolongada con otros servicios en una instancia de 1 GB RAM sin escalar de plan, el servidor aplica los siguientes límites permanentes:

| Servicio | Archivo en servidor | Configuración aplicada |
| :--- | :--- | :--- |
| API `.NET 10` | `/etc/systemd/system/church_platform_api.service` | `DOTNET_gcServer=0`, `DOTNET_GCConserveMemory=9`, `DOTNET_GCHeapHardLimit=0x10000000` (256 MiB), `MemoryHigh=320M`, `MemoryMax=480M`, `CPUQuota=75%`. |
| PostgreSQL 17 | `/etc/postgresql/17/main/conf.d/99-lightsail-lowmem.conf` | `shared_buffers = 64MB`, `max_connections = 35`, `work_mem = 2MB`, `effective_cache_size = 256MB`. |
| `systemd-journald` | `/etc/systemd/journald.conf.d/99-lowmem.conf` | `SystemMaxUse=50M`, `RuntimeMaxUse=16M`. |
| Nginx | `/etc/nginx/nginx.conf` | `worker_processes 1;`. |
| APT | `/var/cache/apt` | Limpieza periódica con `sudo apt-get clean`. |
