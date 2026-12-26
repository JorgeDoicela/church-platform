# Módulo Sermones UI — Catálogo Público y Panel Administrativo

El frontend Angular 21 implementa el módulo de sermones en dos features completamente aisladas con carga diferida (*lazy loading*), `ChangeDetectionStrategy.OnPush`, Signals nativos y cero dependencias cruzadas entre features.

## 1. Rutas y Control de Acceso

| Ruta | Feature | Acceso | Componente principal |
| :--- | :--- | :--- | :--- |
| `/sermones` | `features/sermons` | Público | `SermonsCatalogPageComponent` |
| `/sermones/:slug` | `features/sermons` | Público | `SermonDetailPageComponent` |
| `/sermons` | `features/sermons-admin` | Autenticado (`sermons:catalog:read` o `sermons:catalog:manage`) | `SermonsWorkspacePageComponent` |

## 2. Catálogo y Visor Público (`frontend/src/app/features/sermons/`)

Ubicación: [frontend/src/app/features/sermons](../../frontend/src/app/features/sermons).

| Archivo | Responsabilidad |
| :--- | :--- |
| [sermons.routes.ts](../../frontend/src/app/features/sermons/sermons.routes.ts) | Rutas públicas lazy-loaded `/sermones` y `/sermones/:slug`. |
| [sermons-catalog.page.ts](../../frontend/src/app/features/sermons/pages/sermons-catalog.page.ts) | Catálogo público con banner editorial destacado (sin filtros activos), filtros sincronizados con `queryParams` (serie, predicador, libro bíblico, búsqueda), grilla de 3 columnas y paginación. |
| [sermon-detail.page.ts](../../frontend/src/app/features/sermons/pages/sermon-detail.page.ts) | Página de detalle que reproduce video/audio, renderiza notas estructuradas, registra visualización anónima (`POST /api/public/sermons/{id}/view`) y lista sermones relacionados. |
| [sermon-featured-banner.component.ts](../../frontend/src/app/features/sermons/components/sermon-featured-banner.component.ts) | Tarjeta editorial dividida en 2 columnas para el sermón destacado vigente. |
| [sermon-filter-bar.component.ts](../../frontend/src/app/features/sermons/components/sermon-filter-bar.component.ts) | Selector de series en formato pill con contadores, filtros por predicador, libro bíblico y búsqueda textual. |
| [sermon-card.component.ts](../../frontend/src/app/features/sermons/components/sermon-card.component.ts) | Tarjeta presentacional de sermón con portada WebP, pasaje, predicador, fecha y duración. |
| [sermon-player.component.ts](../../frontend/src/app/features/sermons/components/sermon-player.component.ts) | Reproductor embebido 16:9 mediante [SafeSermonEmbedUrlPipe](../../frontend/src/app/features/sermons/pipes/safe-sermon-embed-url.pipe.ts) (allowlist: `youtube-nocookie.com`, `youtube.com`, `player.vimeo.com`, `facebook.com`) y barra `<audio controls>` cuando existe `audioUrl`. |
| [sermon-notes-viewer.component.ts](../../frontend/src/app/features/sermons/components/sermon-notes-viewer.component.ts) | Presenta `KeyQuote` con tipografía `--font-script`, bosquejo estructurado en bloques seguros sin uso de `innerHTML` y enlace a guía de estudio descargable. |
| [public-sermons-api.service.ts](../../frontend/src/app/features/sermons/services/public-sermons-api.service.ts) | Cliente HTTP tipado hacia `/api/public/sermons/*`. |
| [sermon-format.util.ts](../../frontend/src/app/features/sermons/utils/sermon-format.util.ts) | Utilidades de formato de duración, fechas y parseo seguro de bosquejo (validadas en [sermon-format.util.spec.ts](../../frontend/src/app/features/sermons/utils/sermon-format.util.spec.ts)). |

## 3. Consola Administrativa (`frontend/src/app/features/sermons-admin/`)

Ubicación: [frontend/src/app/features/sermons-admin](../../frontend/src/app/features/sermons-admin).

| Archivo | Responsabilidad |
| :--- | :--- |
| [sermons-admin.routes.ts](../../frontend/src/app/features/sermons-admin/sermons-admin.routes.ts) | Ruta lazy-loaded `/sermons` dentro de `MainShellComponent` (lazy). |
| [sermons-workspace.page.ts](../../frontend/src/app/features/sermons-admin/pages/sermons-workspace.page.ts) | Pestañas **Sermones** (filtros por estado, búsqueda instantánea, publicar/borrador/archivar, destacar en portada, copiar enlace público y eliminar) y **Series**. |
| [sermon-admin-row.component.ts](../../frontend/src/app/features/sermons-admin/components/sermon-admin-row.component.ts) | Fila operativa de cada sermón con acciones rápidas protegidas por permisos RBAC. |
| [sermon-editor-drawer.component.ts](../../frontend/src/app/features/sermons-admin/components/sermon-editor-drawer.component.ts) | Panel lateral con resolución automática de video (`POST /resolve-video-url`), carga directa de portada con conversión a WebP (`POST /upload-image`, categoría `sermons`) y edición completa de metadatos y notas. |
| [sermon-series-grid.component.ts](../../frontend/src/app/features/sermons-admin/components/sermon-series-grid.component.ts) | Grilla administrativa de series bíblicas con conteos de sermones totales y publicados. |
| [sermon-series-drawer.component.ts](../../frontend/src/app/features/sermons-admin/components/sermon-series-drawer.component.ts) | Creación y edición de series con rango bíblico, descripción, carga de portada WebP (`category=series`), estado y orden. |
| [sermons-admin-api.service.ts](../../frontend/src/app/features/sermons-admin/services/sermons-admin-api.service.ts) | Cliente HTTP tipado hacia `/api/ministries/{ministryId}/sermons` y `/sermon-series`. |
| [sermons-admin-state.service.ts](../../frontend/src/app/features/sermons-admin/services/sermons-admin-state.service.ts) | Estado reactivo en Signals para sermones, series y filtros del panel. |

## 4. Integración con Portada Pública (`/`)

[LandingPageComponent](../../frontend/src/app/features/landing/pages/landing.page.ts) consulta primero `GET /api/public/sermons/featured?recentCount=3` para poblar las secciones **Prédica de la semana** y **Nuestros sermones recientes** con enlaces directos a `/sermones/:slug` y `/sermones`, manteniendo respaldo automático hacia `/api/public/broadcasts/archive` y el contenido estático por defecto si aún no hay sermones publicados.
