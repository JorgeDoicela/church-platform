# Frontend Web: Módulo Communications (Angular 21)

## 1. Enrutamiento y Protección RBAC

Definido en [app.routes.ts](../../frontend/src/app/app.routes.ts) y [communications.routes.ts](../../frontend/src/app/features/communications/communications.routes.ts):

| Ruta | Guard aplicado | Carga | Permisos requeridos |
| :--- | :--- | :--- | :--- |
| `/` | Ninguno | Lazy (`LANDING_ROUTES`) | Público |
| `/auth/login` | Ninguno | Lazy (`AUTH_ROUTES`) | Público |
| `/forbidden` | Ninguno | Lazy (`ForbiddenPageComponent`) | Público |
| `/security` | `authGuard` | Lazy (`SECURITY_ROUTES`) | Usuario autenticado (gestión de Passkeys propias) |
| `/communications` | `authGuard` + `permissionGuard` | Lazy (`COMMUNICATIONS_ROUTES`) | Cualquiera de `projects:read`, `assets:read`, `tasks:read` |

La directiva estructural `*appHasPermission` ([has-permission.directive.ts](../../frontend/src/app/core/rbac/has-permission.directive.ts)) oculta controles individuales (corte de video, alineación de audio, descarga externa) cuando el usuario carece del permiso específico.

## 2. Gestión de Estado y Actualización de Trabajos

- **`CommunicationsApiService`:** Capa HTTP estrictamente tipada ([communications-api.service.ts](../../frontend/src/app/features/communications/services/communications-api.service.ts)). Sube archivos temporales mediante `FormData` (`POST .../assets/upload`), encola lotes de normalización (`POST .../jobs/audio-normalize/batch`) y descarga resultados individuales (`GET .../assets/{assetId}/download`) o consolidados en ZIP (`POST .../assets/download-zip`).
- **`CommunicationsStateService`:** Mantiene el estado de `projects`, `assets`, `jobs`, `tasks`, `loading`, `uploadingCount` y `error` en Signals ([communications-state.service.ts](../../frontend/src/app/features/communications/services/communications-state.service.ts)). Mientras existan trabajos en estado `Queued` o `Processing`, consulta `GET .../jobs` cada 3 segundos, sincroniza automáticamente `assets` cuando aparecen nuevos resultados y detiene el polling al finalizar o destruir la vista.

## 3. Catálogo de Componentes de la Feature

| Componente | Tipo | Archivo | Responsabilidad |
| :--- | :--- | :--- | :--- |
| `CommunicationsWorkspacePageComponent` | Smart (Page) | [communications-workspace.page.ts](../../frontend/src/app/features/communications/pages/communications-workspace.page.ts) | Carga el estado inicial, administra el ciclo de vida del polling y organiza las pestañas (`Tablero de Coordinación`, `Herramientas de Video y Audio`, `Archivos y Descargas`, `Cola de Procesos`). |
| `BatchAudioNormalizerPanelComponent` | Dumb (UI) | [batch-audio-normalizer-panel.component.ts](../../frontend/src/app/features/communications/components/batch-audio-normalizer-panel.component.ts) | Carga múltiple de videos/audios, selección en lote, perfiles EBU R128 (`-14`, `-16`, `-23` LUFS y personalizado) y envío de normalización Two-Pass. |
| `CoordinationBoardComponent` | Dumb (UI) | [coordination-board.component.ts](../../frontend/src/app/features/communications/components/coordination-board.component.ts) | Renderiza las 4 columnas de estado (`Backlog`, `InProgress`, `InReview`, `Done`), formulario de alta y cambio de columna. |
| `VideoCutterPanelComponent` | Dumb (UI) | [video-cutter-panel.component.ts](../../frontend/src/app/features/communications/components/video-cutter-panel.component.ts) | Captura activo fuente, rango `startSeconds`/`endSeconds`, modo `losslessCopy` y nombre de salida. |
| `AudioAlignerPanelComponent` | Dumb (UI) | [audio-aligner-panel.component.ts](../../frontend/src/app/features/communications/components/audio-aligner-panel.component.ts) | Captura pista de video, pista de audio externa, `offsetMilliseconds` y normalización LUFS. |
| `MediaJobsPanelComponent` | Dumb (UI) | [media-jobs-panel.component.ts](../../frontend/src/app/features/communications/components/media-jobs-panel.component.ts) | Muestra cola de trabajos, progreso ARIA, etiquetas de lote/LUFS y descarga individual o consolidada en `.zip`. |
