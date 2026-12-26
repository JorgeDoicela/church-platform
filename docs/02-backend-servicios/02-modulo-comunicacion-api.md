# Especificación API: Módulo Communications

Todos los errores retornan el estándar **RFC 7807 (`application/problem+json`)** con `status`, `title`, `detail`, `instance` y `traceId`.

> [!NOTE]
> Los endpoints de autenticación (`/api/auth/login`, `/api/auth/me` y `/api/auth/passkeys/*`) se encuentran especificados en [Seguridad y RBAC](01-seguridad-y-rbac.md).

> [!NOTE]
> El procesamiento pesado de video/audio y descarga de medios externos se ejecuta fuera del servidor con herramientas locales del equipo. El servidor mantiene únicamente proyectos, tablero de coordinación y conversión de portadas públicas a WebP (`<= 10 MiB`).

---

## 1. Endpoints de Communications (`/api/ministries/{ministryId}/communications`)

### 1.1 Proyectos (`ProjectsController`)

Implementados en [ProjectsController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/ProjectsController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../projects?includeArchived=false` | `communications:projects:read` | Lista proyectos de coordinación del ministerio. | `200`, `401`, `403` |
| `POST` | `.../projects` | `communications:projects:manage` | Crea un proyecto/carpeta para organizar tareas del ministerio. | `201`, `400`, `401`, `403` |
| `POST` | `.../projects/{projectId}/archive` | `communications:projects:manage` | Archiva un proyecto existente. | `204`, `404`, `401`, `403` |

### 1.2 Tablero de Coordinación (`TasksController`)

Implementados en [TasksController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Communications/TasksController.cs):

| Método | Ruta | Permiso requerido | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `.../tasks?projectId=` | `communications:tasks:read` | Lista tareas ordenadas por prioridad (`Low`, `Medium`, `High`, `Urgent`) y fecha límite. | `200`, `401`, `403` |
| `POST` | `.../tasks` | `communications:tasks:manage` | Crea una tarea en estado inicial `Backlog`. | `201`, `400`, `401`, `403` |
| `PATCH` | `.../tasks/{taskId}/status` | `communications:tasks:manage` | Cambia el estado (`Backlog`, `InProgress`, `InReview`, `Done`). | `200`, `404`, `401`, `403` |
