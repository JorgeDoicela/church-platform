# Módulo Broadcasting y Visor En Vivo UI (Angular 21)

El soporte de transmisiones en vivo en el frontend se implementa mediante **dos features independientes** sin importaciones cruzadas, 100% Standalone, `ChangeDetectionStrategy.OnPush`, Zoneless y Signals nativos.

## 1. Feature Pública `live` (`/en-vivo` y `/en-vivo/:slug`)

Ubicación: `frontend/src/app/features/live/`.

| Archivo | Responsabilidad |
| :--- | :--- |
| [live.routes.ts](../../frontend/src/app/features/live/live.routes.ts) | Rutas públicas lazy-loaded `/en-vivo` y `/en-vivo/:slug`. |
| [live-watch.page.ts](../../frontend/src/app/features/live/pages/live-watch.page.ts) | Orquesta transmisión activa, cuenta regresiva, replay por slug, archivo y telemetría. |
| [live-player.component.ts](../../frontend/src/app/features/live/components/live-player.component.ts) | Selector pill de plataformas, iframe sanitizado vía allowlist, chat en vivo opcional de YouTube, salto por capítulos (`startSeconds`) y tarjeta nativa para TikTok/Instagram Live. |
| [live-countdown.component.ts](../../frontend/src/app/features/live/components/live-countdown.component.ts) | Cuenta regresiva reactiva, generación nativa de archivo `.ics` y acción de compartir. |
| [live-engagement-panel.component.ts](../../frontend/src/app/features/live/components/live-engagement-panel.component.ts) | Notas del sermón, marcadores de tiempo clicables, CTAs y formulario de peticiones de oración con honeypot. |
| [broadcast-archive-grid.component.ts](../../frontend/src/app/features/live/components/broadcast-archive-grid.component.ts) | Biblioteca filtrable de cultos y prédicas pasadas. |
| [safe-embed-url.pipe.ts](../../frontend/src/app/features/live/pipes/safe-embed-url.pipe.ts) | Valida el origen HTTPS contra allowlist antes de invocar `DomSanitizer.bypassSecurityTrustResourceUrl`. |
| [live-telemetry.service.ts](../../frontend/src/app/features/live/services/live-telemetry.service.ts) | Registra eventos de visualización y heartbeats cada 60s solo con pestaña visible. |

## 2. Feature Administrativa `broadcasting` (`/broadcasting`)

Ubicación: `frontend/src/app/features/broadcasting/`. Protegida por `authGuard` y `permissionGuard` (`broadcasting:lives:read`, `broadcasting:lives:manage`, `broadcasting:analytics:read`).

| Archivo | Responsabilidad |
| :--- | :--- |
| [broadcasting.routes.ts](../../frontend/src/app/features/broadcasting/broadcasting.routes.ts) | Ruta lazy-loaded dentro de `MainShellComponent` con `BroadcastingStateService` proveído a nivel de ruta. |
| [broadcasting-workspace.page.ts](../../frontend/src/app/features/broadcasting/pages/broadcasting-workspace.page.ts) | Orquesta pestañas `Transmisiones`, `Analíticas` y `Peticiones de Oración`. |
| [broadcast-editor-drawer.component.ts](../../frontend/src/app/features/broadcasting/components/broadcast-editor-drawer.component.ts) | Drawer responsive con validación `resolve-url` (oEmbed auto-fill) y gestión de enlaces multiplataforma. |
| [live-control-bar.component.ts](../../frontend/src/app/features/broadcasting/components/live-control-bar.component.ts) | Controles operativos (`Iniciar En Vivo`, `Finalizar`, `Archivar`, `Eliminar`, enlace público). |
| [broadcast-analytics-dashboard.component.ts](../../frontend/src/app/features/broadcasting/components/broadcast-analytics-dashboard.component.ts) | KPIs, gráfico SVG nativo de curva de audiencia concurrente, barras por plataforma, UTM, dispositivos y descarga CSV. |
| [manual-metrics-modal.component.ts](../../frontend/src/app/features/broadcasting/components/manual-metrics-modal.component.ts) | Formulario de registro manual de cierre para TikTok, Instagram y Facebook. |
| [prayer-requests-inbox.component.ts](../../frontend/src/app/features/broadcasting/components/prayer-requests-inbox.component.ts) | Bandeja pastoral con estados `Pendiente`, `Revisada`, `Orada` y `Archivada`. |

## 3. Integración con la Portada Pública (`landing`)

- El botón `En vivo` de [landing.page.ts](../../frontend/src/app/features/landing/pages/landing.page.ts) navega a `/en-vivo`.
- La portada consulta `/api/public/broadcasts/archive?page=1&pageSize=4` al inicializarse para actualizar dinámicamente la última prédica y sermones recientes, manteniendo `DEFAULT_LANDING_CONTENT` como respaldo si aún no existen registros archivados.
