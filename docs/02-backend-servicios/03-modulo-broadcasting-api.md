# Módulo Broadcasting: Transmisiones en Vivo, Analíticas y Oraciones (API)

Este documento especifica el contrato REST, el ciclo de estados, la validación de URLs multiplataforma, la telemetría anónima y el polling en segundo plano del dominio `Broadcasting`.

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

> [!NOTE]
> Además de URLs de video individuales, `BroadcastUrl` admite en YouTube los formatos de canal `/channel/{UC...}/live` (genera embed `https://www.youtube-nocookie.com/embed/live_stream?channel={channelId}&rel=0&modestbranding=1`, sin `live_chat`) y `/@handle/live` (`SupportsEmbed = false`, `SupportsLiveChat = false`, tarjeta con enlace directo).

## 2. Ciclo de Estados de `LiveBroadcast`

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Scheduled : POST /schedule
    Draft --> Live : POST /go-live (requiere >= 1 enlace)
    Scheduled --> Live : POST /go-live (requiere >= 1 enlace)
    Live --> Ended : POST /end
    Ended --> Live : POST /go-live (reanudación)
    Ended --> Scheduled : POST /schedule
    Ended --> Archived : POST /archive
    Draft --> Archived : POST /archive
    Scheduled --> Archived : POST /archive
```

> [!IMPORTANT]
> Una transmisión en estado `Live` no puede eliminarse (`DELETE` retorna `409 Conflict`). Primero debe finalizarse (`POST /end`) o archivarse (`POST /archive`).

## 3. Endpoints Públicos (`/api/public/broadcasts`)

Implementados en [PublicBroadcastsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/PublicBroadcastsController.cs):

| Método | Ruta | Protección | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/broadcasts/active` | Anónimo · `OutputCache` (`30 s`, `VaryByHeader("Origin")`) | Devuelve `activeLive`, `nextScheduled` y `latestReplay`. | `200` |
| `GET` | `/api/public/broadcasts/archive` | Anónimo · `OutputCache` (`30 s`, `VaryByQuery("*")`, `VaryByHeader("Origin")`) | Listado paginado de transmisiones finalizadas/archivadas (`series`, `speaker`, `search`, `page`, `pageSize`). | `200` |
| `GET` | `/api/public/broadcasts/{slug}` | Anónimo · `OutputCache` (`30 s`, `VaryByHeader("Origin")`) | Detalle público de una transmisión por slug (excluye `Draft`). | `200`, `404` |
| `POST` | `/api/public/broadcasts/{broadcastId}/events` | Rate Limit `public-telemetry` (60/min) | Registra evento de telemetría anónima (`PageView`, `Play`, `Heartbeat`, `PlatformSwitch`, `ExternalClick`, `Share`, `CalendarAdd`, `CtaClick`). | `204`, `404`, `429` |
| `POST` | `/api/public/broadcasts/{broadcastId}/prayers` | Rate Limit `public-prayers` (5/10min) + Honeypot | Registra una petición de oración asociada a la transmisión. | `204`, `400`, `404`, `429` |

> [!NOTE]
> Los endpoints públicos `GET` utilizan la política `OutputCachePolicies.PublicBroadcasts` (`public-broadcasts`), invalidada automáticamente mediante `IOutputCacheStore.EvictByTagAsync` en todas las mutaciones de `BroadcastsController`.

## 4. Endpoints Administrativos (`/api/ministries/{ministryId}/broadcasts`)

Implementados en [BroadcastsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/BroadcastsController.cs), [BroadcastAnalyticsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/BroadcastAnalyticsController.cs) y [BroadcastPrayersController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Broadcasting/BroadcastPrayersController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `broadcasting:lives:read` | Lista transmisiones del ministerio con filtro opcional `status`. | `200`, `401`, `403` |
| `GET` | `/{broadcastId}` | `broadcasting:lives:read` | Obtiene detalle administrativo de una transmisión. | `200`, `404`, `401`, `403` |
| `POST` | `/` | `broadcasting:lives:manage` | Crea una transmisión y sus enlaces iniciales. | `201`, `400`, `422`, `401`, `403` |
| `PUT` | `/{broadcastId}` | `broadcasting:lives:manage` | Actualiza metadatos, notas, capítulos (`chaptersJson`) y CTAs (`ctasJson`). | `200`, `404`, `422`, `401`, `403` |
| `POST` | `/resolve-url` | `broadcasting:lives:manage` | Valida URL contra allowlist y consulta oEmbed (YouTube/Vimeo) para sugerir título y miniatura. | `200`, `422`, `401`, `403` |
| `PUT` | `/{broadcastId}/links` | `broadcasting:lives:manage` | Agrega o actualiza el enlace de una plataforma en la transmisión. | `200`, `404`, `422`, `401`, `403` |
| `DELETE` | `/{broadcastId}/links/{platform}` | `broadcasting:lives:manage` | Elimina un enlace de plataforma y mantiene el invariante de enlace primario. | `200`, `404`, `401`, `403` |
| `POST` | `/{broadcastId}/schedule` | `broadcasting:lives:manage` | Programa fecha de inicio (`Scheduled`). | `200`, `404`, `422`, `401`, `403` |
| `POST` | `/{broadcastId}/go-live` | `broadcasting:lives:manage` | Pasa la transmisión a `Live` (requiere al menos un enlace). | `200`, `404`, `422`, `401`, `403` |
| `POST` | `/{broadcastId}/end` | `broadcasting:lives:manage` | Finaliza la transmisión (`Ended`) y la habilita en el archivo. | `200`, `404`, `422`, `401`, `403` |
| `POST` | `/{broadcastId}/archive` | `broadcasting:lives:manage` | Archiva la transmisión (`Archived`). | `200`, `404`, `422`, `401`, `403` |
| `DELETE` | `/{broadcastId}` | `broadcasting:lives:delete` | Elimina una transmisión que no esté en estado `Live`. | `204`, `404`, `409`, `401`, `403` |
| `GET` | `/{broadcastId}/analytics` | `broadcasting:analytics:read` | Devuelve KPIs, serie temporal, desglose por plataforma, tráfico UTM y dispositivos. | `200`, `404`, `401`, `403` |
| `POST` | `/{broadcastId}/analytics/manual` | `broadcasting:analytics:record_manual` | Registra snapshot manual (TikTok, Instagram, Facebook o total consolidado). | `201`, `404`, `401`, `403` |
| `GET` | `/{broadcastId}/analytics/export.csv` | `broadcasting:analytics:read` | Descarga reporte consolidado en CSV (RFC 4180, UTF-8). | `200`, `404`, `401`, `403` |
| `GET` | `/analytics/overview` | `broadcasting:analytics:read` | Resumen comparativo por rango de días (`days=30` por defecto, acotado `7..365`). | `200`, `401`, `403` |
| `GET` | `/prayers` | `broadcasting:prayers:read` | Lista peticiones de oración filtrables por `broadcastId` y `status`. | `200`, `401`, `403` |
| `PATCH` | `/prayers/{prayerId}/status` | `broadcasting:prayers:manage` | Actualiza estado pastoral (`Pending`, `Reviewed`, `Prayed`, `Archived`). | `200`, `404`, `401`, `403` |

## 5. Polling YouTube Data API v3 y Privacidad de Telemetría

- **Polling en segundo plano:** [BroadcastMetricsSyncBackgroundService.cs](../../backend/src/ChurchPlatform.Infrastructure/Broadcasting/BroadcastMetricsSyncBackgroundService.cs) consulta `YouTubeApi:ApiKey` mediante [YouTubeMetricsClient.cs](../../backend/src/ChurchPlatform.Infrastructure/Broadcasting/YouTubeMetricsClient.cs) únicamente cuando existen transmisiones en estado `Live`, con intervalo configurable en `YouTubeApi:PollingIntervalSeconds` (por defecto `180` s, acotado entre `60` y `900`). Si no hay clave configurada, el worker omite el polling sin generar errores.
- **Privacidad:** [BroadcastAnalyticsService.cs](../../backend/src/ChurchPlatform.Application/Broadcasting/Services/BroadcastAnalyticsService.cs) no almacena direcciones IP; deriva `session_hash` mediante `SHA-256(IP|UserAgent|YYYY-MM-DD|DailySalt)`.
