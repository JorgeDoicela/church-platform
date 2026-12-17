# Módulo Broadcasting: Transmisiones en Vivo, Analíticas y Oraciones (API)

Este documento especifica el contrato REST, la validación de URLs multiplataforma, la telemetría anónima y el polling en segundo plano del dominio `Broadcasting`.

## 1. Validación de URLs y Allowlist (`BroadcastUrl`)

Implementado en [BroadcastUrl.cs](../../backend/src/ChurchPlatform.Domain/Broadcasting/BroadcastUrl.cs). El sistema rechaza HTML crudo y solo acepta URLs `http`/`https` (normalizadas a `https`) de hosts autorizados:

| Plataforma | Hosts autorizados | Embed canónico | Chat en vivo |
| :--- | :--- | :--- | :--- |
| `YouTube` | `youtube.com`, `youtu.be`, `youtube-nocookie.com` | `https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1` | Sí (`live_chat`) |
| `Facebook` | `facebook.com`, `web.facebook.com`, `m.facebook.com`, `fb.watch` | `https://www.facebook.com/plugins/video.php?href={url}&show_text=false` | No |
| `TikTok` (VOD) | `tiktok.com` (`/@user/video/{id}`) | `https://www.tiktok.com/embed/v2/{videoId}` | No |
| `TikTok` (Live) | `tiktok.com` (`/@user/live`), `vm.tiktok.com` | `null` (`SupportsEmbed = false`, tarjeta nativa con enlace directo) | No |
| `Instagram` | `instagram.com` | `null` (`SupportsEmbed = false`, tarjeta nativa con enlace directo) | No |
| `Vimeo` | `vimeo.com`, `player.vimeo.com` | `https://player.vimeo.com/video/{videoId}` | No |

## 2. Endpoints Públicos (`/api/public/broadcasts`)

Implementados en [PublicBroadcastsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/PublicBroadcastsController.cs):

| Método | Ruta | Protección | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/public/broadcasts/active` | Anónimo | Devuelve `activeLive`, `nextScheduled` y `latestReplay`. |
| `GET` | `/api/public/broadcasts/archive` | Anónimo | Listado paginado de transmisiones finalizadas/archivadas (`series`, `speaker`, `search`, `page`, `pageSize`). |
| `GET` | `/api/public/broadcasts/{slug}` | Anónimo | Detalle público de una transmisión por slug (excluye `Draft`). |
| `POST` | `/api/public/broadcasts/{broadcastId}/events` | Rate Limit `public-telemetry` (60/min) | Registra evento de telemetría anónima (`PageView`, `Play`, `Heartbeat`, `PlatformSwitch`, `ExternalClick`, `Share`, `CalendarAdd`, `CtaClick`). |
| `POST` | `/api/public/broadcasts/{broadcastId}/prayers` | Rate Limit `public-prayers` (5/10min) + Honeypot | Registra una petición de oración asociada a la transmisión. |

## 3. Endpoints Administrativos (`/api/ministries/{ministryId}/broadcasts`)

Implementados en [BroadcastsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/BroadcastsController.cs), [BroadcastAnalyticsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/BroadcastAnalyticsController.cs) y [BroadcastPrayersController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/BroadcastPrayersController.cs):

| Método | Ruta | Permiso requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | `broadcasting:lives:read` | Lista transmisiones del ministerio con filtro opcional `status`. |
| `GET` | `/{broadcastId}` | `broadcasting:lives:read` | Obtiene detalle administrativo de una transmisión. |
| `POST` | `/` | `broadcasting:lives:manage` | Crea una transmisión y sus enlaces iniciales. |
| `PUT` | `/{broadcastId}` | `broadcasting:lives:manage` | Actualiza metadatos, notas, capítulos (`chaptersJson`) y CTAs (`ctasJson`). |
| `POST` | `/resolve-url` | `broadcasting:lives:manage` | Valida URL contra allowlist y consulta oEmbed (YouTube/Vimeo) para sugerir título y miniatura. |
| `PUT` | `/{broadcastId}/links` | `broadcasting:lives:manage` | Agrega o actualiza el enlace de una plataforma en la transmisión. |
| `DELETE` | `/{broadcastId}/links/{platform}` | `broadcasting:lives:manage` | Elimina un enlace de plataforma y mantiene el invariante de enlace primario. |
| `POST` | `/{broadcastId}/schedule` | `broadcasting:lives:manage` | Programa fecha de inicio (`Scheduled`). |
| `POST` | `/{broadcastId}/go-live` | `broadcasting:lives:manage` | Pasa la transmisión a `Live` (requiere al menos un enlace). |
| `POST` | `/{broadcastId}/end` | `broadcasting:lives:manage` | Finaliza la transmisión (`Ended`) y la habilita en el archivo. |
| `POST` | `/{broadcastId}/archive` | `broadcasting:lives:manage` | Archiva la transmisión (`Archived`). |
| `DELETE` | `/{broadcastId}` | `broadcasting:lives:delete` | Elimina una transmisión que no esté en estado `Live`. |
| `GET` | `/{broadcastId}/analytics` | `broadcasting:analytics:read` | Devuelve KPIs, serie temporal, desglose por plataforma, tráfico UTM y dispositivos. |
| `POST` | `/{broadcastId}/analytics/manual` | `broadcasting:analytics:record_manual` | Registra snapshot manual (TikTok, Instagram, Facebook o total consolidado). |
| `GET` | `/{broadcastId}/analytics/export.csv` | `broadcasting:analytics:read` | Descarga reporte consolidado en CSV (RFC 4180). |
| `GET` | `/analytics/overview` | `broadcasting:analytics:read` | Resumen comparativo por rango de días (`days=7..365`). |
| `GET` | `/prayers` | `broadcasting:prayers:read` | Lista peticiones de oración filtrables por `broadcastId` y `status`. |
| `PATCH` | `/prayers/{prayerId}/status` | `broadcasting:prayers:manage` | Actualiza estado pastoral (`Pending`, `Reviewed`, `Prayed`, `Archived`). |

## 4. Polling YouTube Data API v3 y Privacidad de Telemetría

- **Polling en segundo plano:** [BroadcastMetricsSyncBackgroundService.cs](../../backend/src/ChurchPlatform.Infrastructure/Broadcasting/BroadcastMetricsSyncBackgroundService.cs) consulta `YouTubeApi:ApiKey` mediante [YouTubeMetricsClient.cs](../../backend/src/ChurchPlatform.Infrastructure/Broadcasting/YouTubeMetricsClient.cs) únicamente cuando existen transmisiones en estado `Live`. Si no hay clave configurada, el worker omite el polling sin generar errores.
- **Privacidad:** [BroadcastAnalyticsService.cs](../../backend/src/ChurchPlatform.Application/Broadcasting/Services/BroadcastAnalyticsService.cs) no almacena direcciones IP; deriva `session_hash` mediante `SHA-256(IP|UserAgent|YYYY-MM-DD|DailySalt)`.
