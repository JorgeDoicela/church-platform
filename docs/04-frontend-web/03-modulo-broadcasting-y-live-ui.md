# Módulo Broadcasting y Visor En Vivo UI (Angular 21)

El soporte de transmisiones en vivo en el frontend se implementa mediante **dos features independientes** sin importaciones cruzadas, 100% Standalone, `ChangeDetectionStrategy.OnPush`, Zoneless y Signals nativos.

## 1. Feature Pública `live` (`/envivo` y `/envivo/:slug`)

Ubicación: [frontend/src/app/features/live](../../frontend/src/app/features/live).

| Archivo | Responsabilidad |
| :--- | :--- |
| [live.routes.ts](../../frontend/src/app/features/live/live.routes.ts) | Rutas públicas lazy-loaded `/envivo` y `/envivo/:slug`. |
| [live-watch.page.ts](../../frontend/src/app/features/live/pages/live-watch.page.ts) | Orquesta transmisión activa, cuenta regresiva, estado offline, replay por slug, archivo y telemetría. |
| [live-player.component.ts](../../frontend/src/app/features/live/components/live-player.component.ts) | Selector pill de plataformas, iframe sanitizado vía allowlist, chat en vivo opcional de YouTube, salto por capítulos (`startSeconds`) y tarjeta nativa para TikTok/Instagram Live. |
| [live-countdown.component.ts](../../frontend/src/app/features/live/components/live-countdown.component.ts) | Cuenta regresiva reactiva y acción de compartir. |
| [live-offline-hero.component.ts](../../frontend/src/app/features/live/components/live-offline-hero.component.ts) | Estado visual cuando no existe transmisión activa ni programada, con acceso al último culto grabado y horarios. |
| [live-engagement-panel.component.ts](../../frontend/src/app/features/live/components/live-engagement-panel.component.ts) | Notas del sermón, marcadores de tiempo clicables, CTAs y formulario de peticiones de oración con honeypot. |
| [broadcast-archive-grid.component.ts](../../frontend/src/app/features/live/components/broadcast-archive-grid.component.ts) | Biblioteca filtrable de cultos y prédicas pasadas. |
| [safe-embed-url.pipe.ts](../../frontend/src/app/features/live/pipes/safe-embed-url.pipe.ts) | Valida el origen HTTPS contra allowlist antes de invocar `DomSanitizer.bypassSecurityTrustResourceUrl`. |
| [live-telemetry.service.ts](../../frontend/src/app/features/live/services/live-telemetry.service.ts) | Registra eventos de visualización y heartbeats cada 60s solo con pestaña visible. |
| [public-broadcast-api.service.ts](../../frontend/src/app/features/live/services/public-broadcast-api.service.ts) | Cliente HTTP tipado hacia `/api/public/broadcasts/*`; delega `GET /active` a la caché compartida [PublicBroadcastActiveService](../../frontend/src/app/shared/broadcasts/public-broadcast-active.service.ts) (TTL 30 s). |
| [live-helpers.util.ts](../../frontend/src/app/features/live/utils/live-helpers.util.ts) | Utilidades de validación de URLs de embed y helpers puros (cubiertos por [live-helpers.util.spec.ts](../../frontend/src/app/features/live/utils/live-helpers.util.spec.ts)). |

## 2. Feature Administrativa `broadcasting` (`/broadcasting`)

Ubicación: [frontend/src/app/features/broadcasting](../../frontend/src/app/features/broadcasting). Protegida por `authGuard` y `permissionGuard` (`broadcasting:lives:read`, `broadcasting:lives:manage`, `broadcasting:analytics:read`).

| Archivo | Responsabilidad |
| :--- | :--- |
| [broadcasting.routes.ts](../../frontend/src/app/features/broadcasting/broadcasting.routes.ts) | Ruta lazy-loaded dentro de `MainShellComponent` (lazy) con `BroadcastingStateService` proveído a nivel de ruta. |
| [broadcasting-workspace.page.ts](../../frontend/src/app/features/broadcasting/pages/broadcasting-workspace.page.ts) | Orquesta pestañas `Transmisiones`, `Analíticas` y `Peticiones de Oración`. |
| [broadcast-editor-drawer.component.ts](../../frontend/src/app/features/broadcasting/components/broadcast-editor-drawer.component.ts) | Drawer responsive con validación `resolve-url` (oEmbed auto-fill) y gestión de enlaces multiplataforma. |
| [live-control-bar.component.ts](../../frontend/src/app/features/broadcasting/components/live-control-bar.component.ts) | Controles operativos (`Iniciar En Vivo`, `Finalizar`, `Archivar`, `Eliminar`, enlace público). |
| [broadcast-analytics-dashboard.component.ts](../../frontend/src/app/features/broadcasting/components/broadcast-analytics-dashboard.component.ts) | KPIs, gráfico SVG nativo de curva de audiencia concurrente, barras por plataforma, UTM, dispositivos y descarga CSV. |
| [manual-metrics-modal.component.ts](../../frontend/src/app/features/broadcasting/components/manual-metrics-modal.component.ts) | Formulario de registro manual de cierre para TikTok, Instagram y Facebook. |
| [prayer-requests-inbox.component.ts](../../frontend/src/app/features/broadcasting/components/prayer-requests-inbox.component.ts) | Bandeja pastoral con estados `Pendiente`, `Revisada`, `Orada` y `Archivada`. |
| [broadcasting-api.service.ts](../../frontend/src/app/features/broadcasting/services/broadcasting-api.service.ts) | Cliente HTTP tipado hacia `/api/ministries/{ministryId}/broadcasts/*`. |
| [broadcasting-state.service.ts](../../frontend/src/app/features/broadcasting/services/broadcasting-state.service.ts) | Estado reactivo en Signals para transmisiones, analíticas y bandeja de oraciones. |
| [broadcast-metadata.util.ts](../../frontend/src/app/features/broadcasting/utils/broadcast-metadata.util.ts) | Serialización, parseo y helpers puros de metadatos de transmisiones (capítulos y CTAs). |

## 3. Integración con la Portada Pública (`landing`)

- El botón `En vivo` de [landing.page.ts](../../frontend/src/app/features/landing/pages/landing.page.ts) navega a `/envivo`, y la portada comparte la consulta de `/api/public/broadcasts/active` mediante [PublicBroadcastActiveService](../../frontend/src/app/shared/broadcasts/public-broadcast-active.service.ts) para mostrar el banner superior automático cuando hay un culto en vivo.
- Para las secciones de prédicas en portada, `LandingPageComponent` prioriza `/api/public/sermons/featured?recentCount=3` y utiliza `/api/public/broadcasts/archive?page=1&pageSize=4` como respaldo automático antes de recurrir a `DEFAULT_LANDING_CONTENT`.
