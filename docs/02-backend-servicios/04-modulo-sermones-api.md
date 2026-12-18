# Módulo Sermones — Especificación de API REST

El módulo `Sermons` separa la biblioteca curada de predicaciones de las transmisiones en vivo (`Broadcasting`), permitiendo organizar enseñanzas por series, libro bíblico, predicador, video/audio embebido, guía de estudio y notas estructuradas.

## 1. Modelo de Dominio y Reglas de Negocio

Ubicado en `backend/src/ChurchPlatform.Domain/Sermons/`:

- **`SermonSeries`:** Agrupa sermones en recorridos expositivos con `Slug` único, `ScriptureRange`, `CoverImageUrl`, `Status` (`Active`, `Completed`, `Archived`) y `DisplayOrder`.
- **`Sermon`:** Entidad auditable con `Slug` único, `PreachedOn` (`DateOnly`), `ScriptureReference`, `BibleBook`, `VideoPlatform`, `VideoUrl`, `VideoEmbedUrl`, `AudioUrl`, `ThumbnailUrl`, `StudyGuideUrl`, `KeyQuote`, `NotesMarkdown`, `TagsJson` (`jsonb`), `DurationSeconds`, `Status` (`Draft`, `Published`, `Archived`), `IsFeatured` y `ViewCount`.
  - Solo un sermón en estado `Published` puede marcarse como `IsFeatured = true`.
  - Al destacar un sermón, el servicio limpia automáticamente el indicador `IsFeatured` de otros sermones del mismo ministerio.
  - Si no se especifica `ThumbnailUrl` y el video pertenece a YouTube, el dominio infiere automáticamente `https://i.ytimg.com/vi/{videoId}/hqdefault.jpg`.
- **`SermonMediaUrl`:** Value Object con validación estricta de URLs HTTP/HTTPS y normalización a iframes seguros para YouTube (`youtube-nocookie.com`), Vimeo (`player.vimeo.com`) y Facebook (`facebook.com/plugins/video.php`).

## 2. Endpoints Públicos (`/api/public/sermons`)

Implementados en [PublicSermonsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Sermons/PublicSermonsController.cs) con `[AllowAnonymous]`:

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/public/sermons` | Catálogo paginado de sermones publicados con filtros `series`, `speaker`, `bibleBook`, `tag`, `search`, `page`, `pageSize` y facetas dinámicas (`series`, `speakers`, `bibleBooks`). |
| `GET` | `/api/public/sermons/featured` | Devuelve el sermón destacado vigente (o el publicado más reciente) junto a los `recentCount` sermones publicados más recientes. |
| `GET` | `/api/public/sermons/series` | Lista las series no archivadas que cuentan con al menos un sermón publicado. |
| `GET` | `/api/public/sermons/{slug}` | Detalle completo del sermón publicado, incluyendo `relatedSermons` (misma serie o recientes). |
| `POST` | `/api/public/sermons/{sermonId}/view` | Incremento atómico de `ViewCount` en SQL (`ExecuteUpdateAsync`) protegido con `RateLimitingPolicies.PublicTelemetry`. |

## 3. Endpoints Administrativos RBAC

Todos los endpoints administrativos están acotados por `ministryId` y protegidos con `[HasPermission]`.

### Sermones (`/api/ministries/{ministryId}/sermons`)

Implementados en [SermonsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Sermons/SermonsController.cs):

| Método | Ruta | Permiso requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ministries/{ministryId}/sermons` | `sermons:catalog:read` | Lista sermones del ministerio con filtros opcionales `status`, `seriesId`, `search`. |
| `GET` | `/api/ministries/{ministryId}/sermons/{sermonId}` | `sermons:catalog:read` | Obtiene el detalle administrativo de un sermón. |
| `POST` | `/api/ministries/{ministryId}/sermons` | `sermons:catalog:manage` | Crea un sermón (borrador o publicado inmediatamente). |
| `PUT` | `/api/ministries/{ministryId}/sermons/{sermonId}` | `sermons:catalog:manage` | Actualiza metadatos, multimedia, notas y destacado. |
| `POST` | `/api/ministries/{ministryId}/sermons/{sermonId}/publish` | `sermons:catalog:manage` | Publica un borrador o sermón archivado. |
| `POST` | `/api/ministries/{ministryId}/sermons/{sermonId}/unpublish` | `sermons:catalog:manage` | Regresa un sermón a estado `Draft` y remueve `IsFeatured`. |
| `POST` | `/api/ministries/{ministryId}/sermons/{sermonId}/archive` | `sermons:catalog:manage` | Archiva un sermón y remueve `IsFeatured`. |
| `POST` | `/api/ministries/{ministryId}/sermons/{sermonId}/feature` | `sermons:catalog:manage` | Activa o desactiva el destacado en portada (`?featured=true\|false`). |
| `POST` | `/api/ministries/{ministryId}/sermons/resolve-video-url` | `sermons:catalog:manage` | Valida una URL de video y devuelve plataforma, URL de embed, título/autor (`oEmbed`) y miniatura sugerida. |
| `POST` | `/api/ministries/{ministryId}/sermons/upload-image` | `sermons:catalog:manage` | Recibe una imagen (`multipart/form-data`, máx. 10 MB, PNG/JPG/WebP/GIF validados por magic bytes), la redimensiona a máx. 1600px y la convierte a WebP optimizado vía FFmpeg bajo `PublicMedia:RootPath/{category}/{yyyy}/{MM}/`. |
| `DELETE` | `/api/ministries/{ministryId}/sermons/{sermonId}` | `sermons:catalog:delete` | Elimina definitivamente un sermón. |

### Series (`/api/ministries/{ministryId}/sermon-series`)

Implementados en [SermonSeriesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Sermons/SermonSeriesController.cs):

| Método | Ruta | Permiso requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ministries/{ministryId}/sermon-series` | `sermons:catalog:read` | Lista series del ministerio con conteo de sermones totales y publicados. |
| `POST` | `/api/ministries/{ministryId}/sermon-series` | `sermons:catalog:manage` | Crea una nueva serie bíblica. |
| `PUT` | `/api/ministries/{ministryId}/sermon-series/{seriesId}` | `sermons:catalog:manage` | Edita título, rango bíblico, descripción, portada, estado y orden. |
| `DELETE` | `/api/ministries/{ministryId}/sermon-series/{seriesId}` | `sermons:catalog:delete` | Desvincula sermones asociados (`SeriesId = null`) y elimina la serie. |
