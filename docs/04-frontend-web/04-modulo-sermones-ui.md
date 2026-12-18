# Módulo Sermones UI — Catálogo Público y Panel Administrativo

El frontend Angular 21 implementa el módulo de sermones en dos features completamente aisladas con carga diferida (*lazy loading*), `ChangeDetectionStrategy.OnPush`, Signals nativos y cero dependencias cruzadas entre features.

## 1. Rutas y Control de Acceso

| Ruta | Feature | Acceso | Componente principal |
| :--- | :--- | :--- | :--- |
| `/sermones` | `features/sermons` | Público | `SermonsCatalogPageComponent` |
| `/sermones/:slug` | `features/sermons` | Público | `SermonDetailPageComponent` |
| `/sermons` | `features/sermons-admin` | Autenticado (`sermons:catalog:read` o `sermons:catalog:manage`) | `SermonsWorkspacePageComponent` |

## 2. Catálogo y Visor Público (`frontend/src/app/features/sermons/`)

- **Página de catálogo (`SermonsCatalogPageComponent`):**
  - Destaca el sermón principal en una tarjeta editorial dividida 2 columnas cuando no existen filtros activos.
  - Permite filtrar por serie (selector en formato pill con contador), predicador, libro bíblico y búsqueda textual sincronizada con `queryParams`.
  - Renderiza grilla responsiva de 3 columnas (`SermonCardComponent`) con paginación y estados completos (`loading`, `empty`, `error`, `success`).
- **Página de detalle (`SermonDetailPageComponent`):**
  - `SermonPlayerComponent`: reproduce video embebido 16:9 mediante `SafeSermonEmbedUrlPipe` (validando estrictamente hosts permitidos: `youtube-nocookie.com`, `youtube.com`, `player.vimeo.com`, `facebook.com`) y barra `<audio controls>` cuando existe `audioUrl`.
  - `SermonNotesViewerComponent`: presenta `KeyQuote` con tipografía ceremonial `--font-script`, notas estructuradas en bloques seguros sin uso de `innerHTML` y enlace a guía de estudio descargable.
  - Registra visualización anónima al cargar (`POST /api/public/sermons/{id}/view`) y muestra sermones relacionados.

## 3. Consola Administrativa (`frontend/src/app/features/sermons-admin/`)

- **Workspace (`SermonsWorkspacePageComponent`):**
  - Accesible desde la barra lateral (`MainShellComponent`) bajo la opción **Sermones**.
  - Dos pestañas: **Sermones** (filtros por estado `Todos / Publicados / Borradores / Archivados`, búsqueda instantánea, publicación/borrador/archivo en un clic, botón para destacar en portada, copia de enlace público y eliminación) y **Series** (gestión CRUD de series bíblicas).
- **Editor de Sermón (`SermonEditorDrawerComponent`):**
  - Panel lateral desplazable con detección automática de URL de video (`POST /resolve-video-url`) que normaliza el enlace y autocompleta la miniatura de YouTube.
  - Edición completa de título, predicador, rol, fecha de predicación, serie, pasaje, libro bíblico, duración en minutos, etiquetas, audio, guía de estudio, frase clave y bosquejo Markdown.
- **Editor de Serie (`SermonSeriesDrawerComponent`):**
  - Creación y edición de series con rango bíblico, descripción, portada, estado y orden de visualización.

## 4. Integración con Portada Pública (`/`)

`LandingPageComponent` consulta primero `GET /api/public/sermons/featured?recentCount=3` para poblar las secciones **Prédica de la semana** y **Nuestros sermones recientes** con enlaces directos a `/sermones/:slug` y `/sermones`, manteniendo respaldo automático hacia `/api/public/broadcasts/archive` y el contenido estático por defecto si aún no hay sermones publicados.
