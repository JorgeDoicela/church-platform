# Especificación API: Auth y Módulo Communications

Todos los errores retornan el estándar **RFC 7807 (`ProblemDetails`)** con `status`, `title`, `detail`, `instance` y `traceId`.

---

## 1. Endpoints de Autenticación (`/api/auth`)

Implementados en [AuthController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Identity/AuthController.cs).

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Público | Valida credenciales y emite `AccessToken` + perfil con permisos. | `200`, `400`, `401` |
| `GET` | `/api/auth/me` | Autenticado | Devuelve el perfil actualizado, ministerios asignados y permisos efectivos. | `200`, `401`, `404` |

---

## 2. Endpoints de Communications (`/api/ministries/{ministryId}/communications`)

### 2.1 Proyectos (`ProjectsController`)

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../projects?includeArchived=false` | `communications:projects:read` | Lista proyectos de producción del ministerio. | `200`, `401`, `403` |
| `POST` | `.../projects` | `communications:projects:manage` | Crea un proyecto/carpeta para organizar recursos y tareas. | `201`, `400`, `401`, `403` |
| `POST` | `.../projects/{projectId}/archive` | `communications:projects:manage` | Archiva un proyecto existente. | `204`, `404`, `401`, `403` |

### 2.2 Archivos Temporales y Descargas (`AssetsController`)

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../assets?projectId=&assetType=` | `communications:assets:read` | Lista archivos temporales filtrables por proyecto y tipo (`Video`, `Audio`, `Image`, `Document`). | `200`, `401`, `403` |
| `POST` | `.../assets/upload` | `communications:assets:upload` | Recibe un archivo por streaming (`multipart/form-data`), lo persiste en almacenamiento efímero local y registra el `MediaAsset` en estado `Ready`. | `201`, `400`, `401`, `403` |
| `GET` | `.../assets/{assetId}/download` | `communications:assets:download` | Transmite el archivo por streaming (`FileStreamResult` con `enableRangeProcessing: true`) para descarga directa. | `200`, `404`, `409`, `401`, `403` |
| `POST` | `.../assets/download-zip` | `communications:assets:download` | Empaqueta múltiples activos en un archivo `.zip` temporal (`CompressionLevel.NoCompression`, `DeleteOnClose`) para descarga en lote. | `200`, `400`, `404`, `401`, `403` |

### 2.3 Trabajos de Procesamiento Multimedia (`MediaJobsController`)

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../jobs?projectId=` | `communications:assets:read` | Lista los últimos 100 trabajos multimedia y su porcentaje de progreso. | `200`, `401`, `403` |
| `GET` | `.../jobs/{jobId}` | `communications:assets:read` | Obtiene el estado detallado de un trabajo. | `200`, `404`, `401`, `403` |
| `POST` | `.../jobs/video-cut` | `communications:media:cut` | Encola un corte de video (`startSeconds`, `endSeconds`, `losslessCopy`, `outputFileName`). | `202`, `400`, `404`, `401`, `403` |
| `POST` | `.../jobs/audio-align` | `communications:media:align_audio` | Encola alineación de pista de audio externa sobre video (`offsetMilliseconds`, `normalizeLoudness`, `targetLufs`). | `202`, `400`, `404`, `401`, `403` |
| `POST` | `.../jobs/audio-normalize/batch` | `communications:media:align_audio` | Encola un lote de hasta 50 videos/audios para normalización Two-Pass EBU R128 agrupados por `BatchId`. | `202`, `400`, `404`, `401`, `403` |
| `POST` | `.../jobs/external-download` | `communications:media:download_external` | Encola la descarga directa de una URL HTTP/HTTPS hacia el almacenamiento del ministerio. | `202`, `400`, `401`, `403` |

### 2.4 Tablero de Coordinación (`TasksController`)

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../tasks?projectId=` | `communications:tasks:read` | Lista tareas ordenadas por prioridad y fecha límite. | `200`, `401`, `403` |
| `POST` | `.../tasks` | `communications:tasks:manage` | Crea una tarea en estado inicial `Backlog`. | `201`, `400`, `401`, `403` |
| `PATCH` | `.../tasks/{taskId}/status` | `communications:tasks:manage` | Cambia el estado (`Backlog`, `InProgress`, `InReview`, `Done`). | `200`, `404`, `401`, `403` |

---

## 3. Procesamiento en Segundo Plano (`Channel<T>` + `BackgroundService` + FFmpeg)

El trabajador [MediaJobProcessor.cs](../../backend/src/ChurchPlatform.Infrastructure/Media/MediaJobProcessor.cs) y `MediaJobBackgroundService` consumen la cola nativa `InProcessMediaJobQueue` (`System.Threading.Channels`):

1. Copia el o los activos fuente desde el almacenamiento efímero local a un directorio de trabajo temporal aislado por `JobId`.
2. Invoca FFmpeg mediante `ProcessStartInfo.ArgumentList` (sin concatenación de shell, previniendo inyección de comandos):
   - **`VideoCut`:** usa `-ss` y `-t`; con `losslessCopy = true` aplica `-c copy`, o recodifica con `libx264` + `aac` si es `false`.
   - **`AudioAlign`:** aplica `-itsoffset` en segundos sobre la pista de audio externa, mapea video original (`-map 0:v:0 -c:v copy`) y audio externo (`-map 1:a:0`), aplicando filtro `loudnorm` si `normalizeLoudness = true`.
   - **`AudioNormalize` (Two-Pass EBU R128):** ejecuta una primera pasada de análisis (`loudnorm=...:print_format=json`) para medir `input_i`, `input_tp`, `input_lra`, `input_thresh` y `target_offset`, y una segunda pasada lineal (`linear=true`) copiando el stream de video sin recodificar (`-c:v copy -c:a aac -ar 48000 -movflags +faststart`). La concurrencia está acotada mediante `SemaphoreSlim` (`MediaProcessing:MaxConcurrentJobs`, por defecto `2`).
   - **`ExternalDownload`:** transmite la respuesta HTTP por stream a disco.
3. Guarda el archivo resultante en el almacenamiento efímero local, registra un nuevo `MediaAsset` en estado `Ready`, vincula `OutputAssetId` al `MediaJob` y elimina el directorio temporal en el bloque `finally`. El servicio `EphemeralStorageCleanupService` (`BackgroundService` + `PeriodicTimer`) purga cada hora los archivos que superen `Storage:RetentionHours`.
