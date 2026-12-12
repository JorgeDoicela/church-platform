# Frontend Web: Módulo Communications (Angular 21)

## 1. Enrutamiento y Protección RBAC

Definido en [app.routes.ts](../../frontend/src/app/app.routes.ts) y [communications.routes.ts](../../frontend/src/app/features/communications/communications.routes.ts):

| Ruta | Guard aplicado | Carga | Permisos requeridos |
| :--- | :--- | :--- | :--- |
| `/auth/login` | Ninguno | Lazy (`AUTH_ROUTES`) | Público |
| `/forbidden` | Ninguno | Lazy (`ForbiddenPageComponent`) | Público |
| `/communications` | `authGuard` + `permissionGuard` | Lazy (`COMMUNICATIONS_ROUTES`) | Cualquiera de `projects:read`, `assets:read`, `tasks:read` |

La directiva estructural `*appHasPermission` ([has-permission.directive.ts](../../frontend/src/app/core/rbac/has-permission.directive.ts)) oculta controles individuales (corte de video, alineación de audio, descarga externa) cuando el usuario carece del permiso específico.

## 2. Gestión de Estado y Actualización de Trabajos

- **`CommunicationsApiService`:** Capa HTTP estrictamente tipada ([communications-api.service.ts](../../frontend/src/app/features/communications/services/communications-api.service.ts)). Sube archivos temporales mediante `FormData` (`POST .../assets/upload`) y descarga resultados autenticados vía `Blob` (`GET .../assets/{assetId}/download`).
- **`CommunicationsStateService`:** Mantiene el estado de `projects`, `assets`, `jobs`, `tasks`, `loading` y `error` en Signals ([communications-state.service.ts](../../frontend/src/app/features/communications/services/communications-state.service.ts)). Mientras existan trabajos en estado `Queued` o `Processing`, consulta `GET .../jobs` cada 3 segundos y detiene el polling automáticamente cuando todos finalizan o al destruir la vista.

## 3. Catálogo de Componentes de la Feature

| Componente | Tipo | Archivo | Responsabilidad |
| :--- | :--- | :--- | :--- |
| `CommunicationsWorkspacePageComponent` | Smart (Page) | [communications-workspace.page.ts](../../frontend/src/app/features/communications/pages/communications-workspace.page.ts) | Carga el estado inicial, administra el ciclo de vida del polling y organiza las pestañas (`Coordination Board`, `Video & Audio Tools`, `Assets & Downloads`, `Job Queue`). |
| `CoordinationBoardComponent` | Dumb (UI) | [coordination-board.component.ts](../../frontend/src/app/features/communications/components/coordination-board.component.ts) | Renderiza las 4 columnas de estado (`Backlog`, `InProgress`, `InReview`, `Done`), formulario de alta y cambio de columna. |
| `VideoCutterPanelComponent` | Dumb (UI) | [video-cutter-panel.component.ts](../../frontend/src/app/features/communications/components/video-cutter-panel.component.ts) | Captura activo fuente, rango `startSeconds`/`endSeconds`, modo `losslessCopy` y nombre de salida. |
| `AudioAlignerPanelComponent` | Dumb (UI) | [audio-aligner-panel.component.ts](../../frontend/src/app/features/communications/components/audio-aligner-panel.component.ts) | Captura pista de video, pista de audio externa, `offsetMilliseconds` y normalización LUFS. |
| `MediaJobsPanelComponent` | Dumb (UI) | [media-jobs-panel.component.ts](../../frontend/src/app/features/communications/components/media-jobs-panel.component.ts) | Muestra cola de trabajos, barra de progreso ARIA y botón de descarga para trabajos completados. |
