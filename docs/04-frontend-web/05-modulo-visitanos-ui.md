# Módulo Visítanos y Gestión de Horarios UI (`/visitanos` y `/schedules`)

Documenta la vista pública `/visitanos` ([frontend/src/app/features/visit](../../frontend/src/app/features/visit)), los servicios compartidos de horarios ([frontend/src/app/shared/schedules](../../frontend/src/app/shared/schedules)) y el panel administrativo `/schedules` ([frontend/src/app/features/schedules-admin](../../frontend/src/app/features/schedules-admin)).

## 1. Arquitectura y Aislamiento

- **Ruta pública:** `/visitanos` cargada con lazy loading mediante `VISIT_ROUTES` ([visit.routes.ts](../../frontend/src/app/features/visit/visit.routes.ts)).
- **Ruta administrativa:** `/schedules` protegida por `authGuard` y `permissionGuard([PERMISSIONS.schedules.catalogRead, PERMISSIONS.schedules.catalogManage])` dentro de `MainShellComponent` (lazy), cargada mediante `SCHEDULES_ADMIN_ROUTES` ([schedules-admin.routes.ts](../../frontend/src/app/features/schedules-admin/schedules-admin.routes.ts)).
- **Reutilización sin acoplamiento entre features:**
  - [PublicSchedulesService](../../frontend/src/app/shared/schedules/public-schedules.service.ts), [public-schedule.models.ts](../../frontend/src/app/shared/schedules/public-schedule.models.ts) y [public-schedule.utils.ts](../../frontend/src/app/shared/schedules/public-schedule.utils.ts) viven en `frontend/src/app/shared/schedules/` y son consumidos por `features/landing`, `features/visit` y `features/schedules-admin`.
  - [VisitMap3dComponent](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d.component.ts) vive en `frontend/src/app/shared/components/visit-map-3d/`.

## 2. Página Pública (`/visitanos`) e Integración con Portada (`/`)

| Componente / Archivo | Responsabilidad |
| :--- | :--- |
| [visit.page.ts](../../frontend/src/app/features/visit/pages/visit.page.ts) | Página contenedora (`Smart`): consulta `GET /api/public/schedules`, gestiona estados `loading`/`error`/`empty`/`success` y calcula la próxima reunión en tiempo real. |
| [visit-hero.component.ts](../../frontend/src/app/features/visit/components/visit-hero.component.ts) | Encabezado fotográfico con CTAs a Google Maps, copia de dirección y aviso de la próxima reunión calculada desde la base de datos. |
| [visit-schedules.component.ts](../../frontend/src/app/features/visit/components/visit-schedules.component.ts) | Grilla responsiva de horarios semanales con día, modalidad (`Presencial`, `Virtual / Zoom`, `Híbrido`), rango horario, ubicación y enlace virtual opcional. |
| [visit-map-hub.component.ts](../../frontend/src/app/features/visit/components/visit-map-hub.component.ts) | Mapa dual Google Maps / 3D (`@defer (on viewport)`, carga diferida de `/assets/maplibre/maplibre-gl.css` y `maplibre-gl-worker.mjs`), coordenadas GPS copiables y rutas por medio de transporte. |
| [landing.page.ts](../../frontend/src/app/features/landing/pages/landing.page.ts) | Sincroniza dinámicamente desde `GET /api/public/schedules` el badge principal del hero, el resumen de horarios en la sección de ubicación y la lista de horarios del footer. |

## 3. Panel Administrativo de Horarios (`/schedules`)

| Componente / Archivo | Responsabilidad |
| :--- | :--- |
| [schedules-workspace.page.ts](../../frontend/src/app/features/schedules-admin/pages/schedules-workspace.page.ts) | Consola administrativa con filtros por estado (`Todos`, `Activos`, `Ocultos`), modalidad, día de la semana y búsqueda textual. |
| [schedule-admin-row.component.ts](../../frontend/src/app/features/schedules-admin/components/schedule-admin-row.component.ts) | Tarjeta de fila con acciones RBAC de reordenamiento (`↑`/`↓`), edición, activación/ocultación y eliminación. |
| [schedule-editor-drawer.component.ts](../../frontend/src/app/features/schedules-admin/components/schedule-editor-drawer.component.ts) | Drawer lateral para crear/editar horarios con vista previa pública en tiempo real, cálculo automático de duración y validación de rangos horarios y URLs. |
| [schedules-admin-state.service.ts](../../frontend/src/app/features/schedules-admin/services/schedules-admin-state.service.ts) y [schedules-admin-api.service.ts](../../frontend/src/app/features/schedules-admin/services/schedules-admin-api.service.ts) | Estado reactivo con Signals y cliente HTTP contra `/api/ministries/{ministryId}/schedules`. |

## 4. Utilidades y Pruebas

- [public-schedule.utils.ts](../../frontend/src/app/shared/schedules/public-schedule.utils.ts) validado por [public-schedule.utils.spec.ts](../../frontend/src/app/shared/schedules/public-schedule.utils.spec.ts).
- [visit-schedule.util.ts](../../frontend/src/app/features/visit/utils/visit-schedule.util.ts) validado por [visit-schedule.util.spec.ts](../../frontend/src/app/features/visit/utils/visit-schedule.util.spec.ts).
