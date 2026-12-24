# Especificación API: Módulo Communications y Procesamiento Multimedia

Todos los errores retornan el estándar **RFC 7807 (`application/problem+json`)** con `status`, `title`, `detail`, `instance` y `traceId`.

> [!NOTE]
> Los endpoints de autenticación (`/api/auth/login`, `/api/auth/me` y `/api/auth/passkeys/*`) se encuentran especificados en [Seguridad y RBAC](01-seguridad-y-rbac.md).

---

## 1. Endpoints de Communications (`/api/ministries/{ministryId}/communications`)

### 1.1 Proyectos (`ProjectsController`)

Implementados en [ProjectsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/ProjectsController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../projects?includeArchived=false` | `communications:projects:read` | Lista proyectos de producción del ministerio. | `200`, `401`, `403` |
| `POST` | `.../projects` | `communications:projects:manage` | Crea un proyecto/carpeta para organizar recursos y tareas. | `201`, `400`, `401`, `403` |
| `POST` | `.../projects/{projectId}/archive` | `communications:projects:manage` | Archiva un proyecto existente. | `204`, `404`, `401`, `403` |

### 1.2 Archivos Temporales y Descargas (`AssetsController`)

Implementados en [AssetsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/AssetsController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../assets?projectId=&assetType=` | `communications:assets:read` | Lista archivos temporales filtrables por proyecto y tipo (`Video`, `Audio`, `Image`, `Document`). | `200`, `401`, `403` |
| `POST` | `.../assets/upload` | `communications:assets:upload` | Recibe un archivo por streaming (`multipart/form-data`, campos `file`, `assetType`, `mediaProjectId?`, `tags[]?`, límite **2 GiB**), lo persiste en almacenamiento efímero local y registra el `MediaAsset` en estado `Ready`. | `201`, `400`, `401`, `403` |
| `GET` | `.../assets/{assetId}/download` | `communications:assets:download` | Transmite el archivo por streaming (`FileStreamResult` con `enableRangeProcessing: true`) para descarga directa. | `200`, `404`, `409`, `401`, `403` |
| `POST` | `.../assets/download-zip` | `communications:assets:download` | Empaqueta múltiples activos en un archivo `.zip` temporal (`CompressionLevel.NoCompression`, `DeleteOnClose`) para descarga en lote. | `200`, `400`, `404`, `401`, `403` |
| `DELETE` | `.../assets/{assetId}` | `communications:assets:delete` | Archiva el activo en base de datos y elimina el archivo físico del almacenamiento efímero local. | `204`, `404`, `401`, `403` |
| `POST` | `.../assets/delete-batch` | `communications:assets:delete` | Archiva en lote hasta 50 activos y elimina sus archivos físicos del almacenamiento efímero local. | `204`, `400`, `404`, `401`, `403` |

### 1.3 Trabajos de Procesamiento Multimedia (`MediaJobsController`)

Implementados en [MediaJobsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/MediaJobsController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../jobs?projectId=` | `communications:assets:read` | Lista los últimos 100 trabajos multimedia y su porcentaje de progreso. | `200`, `401`, `403` |
| `GET` | `.../jobs/{jobId}` | `communications:assets:read` | Obtiene el estado detallado de un trabajo (`Queued`, `Processing`, `Completed`, `Failed`, `Cancelled`) y tipo (`VideoCut`, `AudioAlign`, `AudioNormalize`, `ExternalDownload`, `ProxyGeneration`). | `200`, `404`, `401`, `403` |
| `POST` | `.../jobs/video-cut` | `communications:media:cut` | Encola un corte de video (`startSeconds`, `endSeconds`, `losslessCopy`, `outputFileName`). | `202`, `400`, `404`, `401`, `403` |
| `POST` | `.../jobs/audio-align` | `communications:media:align_audio` | Encola alineación de pista de audio externa sobre video (`offsetMilliseconds`, `normalizeLoudness`, `targetLufs`). | `202`, `400`, `404`, `401`, `403` |
| `POST` | `.../jobs/audio-normalize/batch` | `communications:media:align_audio` | Encola un lote de hasta 50 videos/audios para normalización Two-Pass EBU R128 agrupados por `BatchId`. | `202`, `400`, `404`, `401`, `403` |
| `POST` | `.../jobs/external-download/inspect` | `communications:media:download_external` | Inspecciona un enlace público de YouTube o Facebook mediante `yt-dlp` sin descargar el archivo y devuelve título, canal, duración, miniatura y resoluciones disponibles. | `200`, `400`, `401`, `403` |
| `POST` | `.../jobs/external-download` | `communications:media:download_external` | Encola la descarga de video (`VideoMp4`) o audio (`AudioMp3`, `AudioM4a`) desde YouTube, Facebook o URL HTTP/HTTPS directa con control de calidad (`Best`, `P1080`, `P720`, `P480`) y protección anti-SSRF. | `202`, `400`, `401`, `403` |

### 1.4 Tablero de Coordinación (`TasksController`)

Implementados en [TasksController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/TasksController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../tasks?projectId=` | `communications:tasks:read` | Lista tareas ordenadas por prioridad (`Low`, `Medium`, `High`, `Urgent`) y fecha límite. | `200`, `401`, `403` |
| `POST` | `.../tasks` | `communications:tasks:manage` | Crea una tarea en estado inicial `Backlog`. | `201`, `400`, `401`, `403` |
| `PATCH` | `.../tasks/{taskId}/status` | `communications:tasks:manage` | Cambia el estado (`Backlog`, `InProgress`, `InReview`, `Done`). | `200`, `404`, `401`, `403` |

---

## 2. Procesamiento en Segundo Plano (`Channel<T>` + `BackgroundService` + FFmpeg)

El trabajador [MediaJobProcessor.cs](../../backend/src/ChurchPlatform.Infrastructure/Media/MediaJobProcessor.cs) y [MediaJobBackgroundService.cs](../../backend/src/ChurchPlatform.Infrastructure/Media/MediaJobBackgroundService.cs) consumen la cola nativa [InProcessMediaJobQueue.cs](../../backend/src/ChurchPlatform.Infrastructure/Media/InProcessMediaJobQueue.cs) (`System.Threading.Channels`):

1. Al iniciar la aplicación, `MediaJobBackgroundService` recupera trabajos pendientes: reencola en `InProcessMediaJobQueue` los que permanecen en estado `Queued` y marca como `Failed` (`"Job execution was interrupted by a service restart."`) los que quedaron en estado `Processing` al reiniciarse el servicio.
2. Copia el o los activos fuente desde el almacenamiento efímero local a un directorio de trabajo temporal aislado por `JobId` (`MediaProcessing:TempDirectory`).
3. Invoca FFmpeg mediante `ProcessStartInfo.ArgumentList` (sin concatenación de shell, previniendo inyección de comandos):
   - **`VideoCut`:** usa `-ss` y `-t`; con `losslessCopy = true` aplica `-c copy`, o recodifica con `libx264` + `aac` si es `false`.
   - **`AudioAlign`:** aplica `-itsoffset` en segundos sobre la pista de audio externa, mapea video original (`-map 0:v:0 -c:v copy`) y audio externo (`-map 1:a:0`), aplicando filtro `loudnorm` si `normalizeLoudness = true`.
   - **`AudioNormalize` (Two-Pass EBU R128):** ejecuta una primera pasada de análisis (`loudnorm=...:print_format=json`) para medir `input_i`, `input_tp`, `input_lra`, `input_thresh` y `target_offset`, y una segunda pasada lineal (`linear=true`) copiando el stream de video sin recodificar (`-c:v copy -c:a aac -ar 48000 -movflags +faststart`). La concurrencia está acotada mediante `SemaphoreSlim` (`MediaProcessing:MaxConcurrentJobs`, por defecto `2`, acotado entre `1` y `4`).
   - **`ExternalDownload`:** delega al puerto `IExternalMediaDownloader` ([YtDlpExternalMediaDownloader.cs](../../backend/src/ChurchPlatform.Infrastructure/Media/YtDlpExternalMediaDownloader.cs)). Para enlaces de **YouTube** y **Facebook**, invoca `yt-dlp` con `ArgumentList` (sin concatenación de shell), límite de tamaño (`MediaProcessing:MaxDownloadFileSizeMb`), timeout configurable (`MediaProcessing:DownloadTimeoutMinutes`), progreso en tiempo real y combinación con FFmpeg (`--merge-output-format mp4` + `+faststart` o extracción de audio MP3/M4A). Para URLs directas seguras (con bloqueo anti-SSRF de hosts locales/privados), realiza streaming HTTP a disco.
4. Guarda el archivo resultante en el almacenamiento efímero local, registra un nuevo `MediaAsset` en estado `Ready`, vincula `OutputAssetId` al `MediaJob` y elimina el directorio temporal en el bloque `finally`.
5. El servicio `EphemeralStorageCleanupService` ([LocalEphemeralFileStorageService.cs](../../backend/src/ChurchPlatform.Infrastructure/Storage/LocalEphemeralFileStorageService.cs), `BackgroundService` + `PeriodicTimer`) purga cada hora los archivos que superen `Storage:RetentionHours` (por defecto `24` horas).
