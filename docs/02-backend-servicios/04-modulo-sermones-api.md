# Módulo Sermones — Especificación de API REST

El módulo `Sermons` separa la biblioteca curada de predicaciones de las transmisiones en vivo (`Broadcasting`), permitiendo organizar enseñanzas por series, libro bíblico, predicador, video/audio embebido, guía de estudio y notas estructuradas.

## 1. Modelo de Dominio y Reglas de Negocio

Ubicado en [backend/src/ChurchPlatform.Domain/Sermons](../../backend/src/ChurchPlatform.Domain/Sermons):

- **`SermonSeries`:** Agrupa sermones en recorridos expositivos con `Slug` único, `ScriptureRange`, `CoverImageUrl`, `Status` (`Active`, `Completed`, `Archived`) y `DisplayOrder`.
- **`Sermon`:** Entidad auditable con `Slug` único, `PreachedOn` (`DateOnly`), `ScriptureReference`, `BibleBook`, `VideoPlatform`, `VideoUrl`, `VideoEmbedUrl`, `AudioUrl`, `ThumbnailUrl`, `StudyGuideUrl`, `KeyQuote`, `NotesMarkdown`, `TagsJson` (`jsonb`), `DurationSeconds`, `Status` (`Draft`, `Published`, `Archived`), `IsFeatured` y `ViewCount`.
  - Solo un sermón en estado `Published` puede marcarse como `IsFeatured = true` (intentarlo en otro estado lanza `DomainException` -> HTTP `422`).
  - Al destacar un sermón, el servicio limpia automáticamente el indicador `IsFeatured` de otros sermones del mismo ministerio.
  - Al despublicar (`unpublish`) o archivar (`archive`), se limpia automáticamente `IsFeatured`.
  - Si no se especifica `ThumbnailUrl` y el video pertenece a YouTube, el dominio infiere automáticamente `https://i.ytimg.com/vi/{videoId}/hqdefault.jpg`.
- **`SermonMediaUrl`:** Value Object con validación estricta de URLs HTTP/HTTPS y normalización a iframes seguros para YouTube (`youtube-nocookie.com`), Vimeo (`player.vimeo.com`) y Facebook (`facebook.com/plugins/video.php`).

## 2. Endpoints Públicos (`/api/public/sermons`)

Implementados en [PublicSermonsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Sermons/PublicSermonsController.cs) con `[AllowAnonymous]`:

| Método | Ruta | Protección | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/sermons` | Anónimo · `OutputCache` (`2 min`, `VaryByQuery("*")`, `VaryByHeader("Origin")`) | Catálogo paginado de sermones publicados con filtros `series`, `speaker`, `bibleBook`, `tag`, `search`, `page` (`1`), `pageSize` (`12`) y facetas dinámicas (`series`, `speakers`, `bibleBooks`). | `200` |
| `GET` | `/api/public/sermons/featured?recentCount=3` | Anónimo · `OutputCache` (`2 min`, `VaryByQuery("*")`, `VaryByHeader("Origin")`) | Devuelve el sermón destacado vigente (o el publicado más reciente) junto a los `recentCount` sermones publicados más recientes. | `200` |
| `GET` | `/api/public/sermons/series` | Anónimo · `OutputCache` (`2 min`, `VaryByHeader("Origin")`) | Lista las series no archivadas que cuentan con al menos un sermón publicado. | `200` |
| `GET` | `/api/public/sermons/{slug}` | Anónimo · `OutputCache` (`2 min`, `VaryByHeader("Origin")`) | Detalle completo del sermón publicado, incluyendo `relatedSermons` (misma serie o recientes). | `200`, `404` |
| `POST` | `/api/public/sermons/{sermonId}/view` | Rate Limit `public-telemetry` (60/min) | Incremento atómico de `ViewCount` en SQL (`ExecuteUpdateAsync`). | `204`, `404`, `429` |

> [!NOTE]
> Los endpoints públicos `GET` utilizan la política `OutputCachePolicies.PublicSermons` (`public-sermons`), invalidada automáticamente mediante `IOutputCacheStore.EvictByTagAsync` en todas las mutaciones de `SermonsController` y `SermonSeriesController`.

## 3. Endpoints Administrativos RBAC

Todos los endpoints administrativos están acotados por `ministryId` y protegidos con `[HasPermission]`.

### 3.1 Sermones (`/api/ministries/{ministryId}/sermons`)

Implementados en [SermonsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Sermons/SermonsController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../sermons?status=&seriesId=&search=` | `sermons:catalog:read` | Lista sermones del ministerio con filtros opcionales. | `200`, `401`, `403` |
| `GET` | `.../sermons/{sermonId}` | `sermons:catalog:read` | Obtiene el detalle administrativo de un sermón. | `200`, `404`, `401`, `403` |
| `POST` | `.../sermons` | `sermons:catalog:manage` | Crea un sermón (borrador o publicado inmediatamente). | `201`, `400`, `422`, `401`, `403` |
| `PUT` | `.../sermons/{sermonId}` | `sermons:catalog:manage` | Actualiza metadatos, multimedia, notas y destacado. | `200`, `404`, `422`, `401`, `403` |
| `POST` | `.../sermons/{sermonId}/publish` | `sermons:catalog:manage` | Publica un borrador o sermón archivado. | `200`, `404`, `401`, `403` |
| `POST` | `.../sermons/{sermonId}/unpublish` | `sermons:catalog:manage` | Regresa un sermón a estado `Draft` y remueve `IsFeatured`. | `200`, `404`, `401`, `403` |
| `POST` | `.../sermons/{sermonId}/archive` | `sermons:catalog:manage` | Archiva un sermón y remueve `IsFeatured`. | `200`, `404`, `401`, `403` |
| `POST` | `.../sermons/{sermonId}/feature?featured=true` | `sermons:catalog:manage` | Activa o desactiva el destacado en portada (`featured=true\|false`). | `200`, `404`, `422`, `401`, `403` |
| `POST` | `.../sermons/resolve-video-url` | `sermons:catalog:manage` | Valida una URL de video y devuelve plataforma, URL de embed, título/autor (`oEmbed`) y miniatura sugerida. | `200`, `422`, `401`, `403` |
| `POST` | `.../sermons/upload-image` | `sermons:catalog:manage` | Recibe `multipart/form-data` (`file`, `category = sermons\|series`, `slugHint?`, máx. `10 MiB`), valida magic bytes (PNG/JPG/WebP), redimensiona solo si supera `PublicMedia:MaxWidthPx` (`1600px`) y convierte a WebP vía `cwebp` (`libwebp`, timeout 30s) bajo `PublicMedia:RootPath/{category}/{yyyy}/{MM}/`. | `201`, `400`, `401`, `403` |
| `DELETE` | `.../sermons/{sermonId}` | `sermons:catalog:delete` | Elimina definitivamente un sermón. | `204`, `404`, `401`, `403` |

### 3.2 Series Bíblicas (`/api/ministries/{ministryId}/sermon-series`)

Implementados en [SermonSeriesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Sermons/SermonSeriesController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../sermon-series` | `sermons:catalog:read` | Lista series del ministerio con conteo de sermones totales y publicados. | `200`, `401`, `403` |
| `POST` | `.../sermon-series` | `sermons:catalog:manage` | Crea una nueva serie bíblica. | `201`, `422`, `401`, `403` |
| `PUT` | `.../sermon-series/{seriesId}` | `sermons:catalog:manage` | Edita título, rango bíblico, descripción, portada, estado y orden. | `200`, `404`, `422`, `401`, `403` |
| `DELETE` | `.../sermon-series/{seriesId}` | `sermons:catalog:delete` | Desvincula sermones asociados (`SeriesId = null`) y elimina la serie. | `204`, `404`, `401`, `403` |

## 4. Pipeline de Carga de Imágenes WebP (`PublicWebpImageStorageService`)

Implementado en [PublicWebpImageStorageService.cs](../../backend/src/ChurchPlatform.Infrastructure/Storage/PublicWebpImageStorageService.cs):

1. Valida categoría permitida (`sermons`, `series`, `events`, `ministries`) y tamaño máximo (`PublicMedia:MaxUploadBytes`, 10 MiB por defecto).
2. Verifica firma binaria (magic bytes) de PNG, JPEG o WebP; rechaza cualquier otro archivo independientemente de su extensión.
3. Lee el ancho original desde el encabezado binario en C# puro (sin decodificar la imagen en RAM), normaliza `slugHint` eliminando acentos y caracteres no ASCII, añade un sufijo hexadecimal de 8 caracteres y ejecuta `cwebp -q 82 -m 6 -mt -quiet` (añadiendo `-resize 1600 0` únicamente si el ancho supera `MaxWidthPx`, evitando *upscaling*).
4. Procesa en el directorio temporal `{PublicMedia:RootPath}/.tmp` (mismo filesystem para `File.Move` atómico), mueve el resultado a `{PublicMedia:RootPath}/{category}/{yyyy}/{MM}/{slug}-{shortId}.webp` y retorna `{ relativeUrl, fileName, sizeBytes, contentType: "image/webp" }`.
