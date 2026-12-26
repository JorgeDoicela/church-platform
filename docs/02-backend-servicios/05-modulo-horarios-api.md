# Módulo Horarios (API Pública y Administrativa)

El módulo `Schedules` administra los horarios semanales de cultos y reuniones de la iglesia desde PostgreSQL (schema `schedules`, tabla `service_schedules`), exponiendo un endpoint público de solo lectura para la portada (`/`) y `/visitanos`, y endpoints CRUD con autorización RBAC por ministerio para el panel `/schedules`.

## 1. Endpoints Públicos (`/api/public/schedules`)

Implementados en [PublicSchedulesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Schedules/PublicSchedulesController.cs):

| Método | Ruta | Acceso | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/public/schedules` | Anónimo · `OutputCache` (`5 min`, `VaryByHeader("Origin")`) | Lista todos los horarios activos (`IsActive = true`) ordenados por `DisplayOrder`, `DayOfWeek` y `StartTime`. Invalidado automáticamente mediante `EvictByTagAsync("public-schedules")` en las mutaciones de `SchedulesController`. | `200` |

## 2. Endpoints Administrativos (`/api/ministries/{ministryId}/schedules`)

Implementados en [SchedulesController.cs](../../backend/src/ChurchPlatform.Api/Controllers/Schedules/SchedulesController.cs) y orquestados por [ServiceScheduleService.cs](../../backend/src/ChurchPlatform.Application/Schedules/Services/ServiceScheduleService.cs):

| Método | Ruta | Permiso RBAC | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/ministries/{ministryId}/schedules` | `schedules:catalog:read` | Lista horarios del ministerio con filtros opcionales (`isActive`, `modality`, `dayOfWeek`, `search`). | `200`, `401`, `403` |
| `GET` | `/api/ministries/{ministryId}/schedules/{scheduleId}` | `schedules:catalog:read` | Obtiene el detalle de un horario específico perteneciente al ministerio. | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/schedules` | `schedules:catalog:manage` | Crea un nuevo horario semanal validando invariantes de dominio y formato `HH:mm`. | `201`, `400`, `401`, `403`, `404`, `422` |
| `PUT` | `/api/ministries/{ministryId}/schedules/{scheduleId}` | `schedules:catalog:manage` | Actualiza completamente un horario existente. | `200`, `400`, `401`, `403`, `404`, `422` |
| `POST` | `/api/ministries/{ministryId}/schedules/{scheduleId}/activate` | `schedules:catalog:manage` | Marca el horario como visible públicamente (`IsActive = true`). | `200`, `401`, `403`, `404` |
| `POST` | `/api/ministries/{ministryId}/schedules/{scheduleId}/deactivate` | `schedules:catalog:manage` | Oculta el horario del sitio público sin eliminarlo (`IsActive = false`). | `200`, `401`, `403`, `404` |
| `PUT` | `/api/ministries/{ministryId}/schedules/reorder` | `schedules:catalog:manage` | Reasigna secuencialmente `DisplayOrder` según `OrderedIds` y devuelve la lista ordenada. | `200`, `400`, `401`, `403` |
| `DELETE` | `/api/ministries/{ministryId}/schedules/{scheduleId}` | `schedules:catalog:delete` | Elimina definitivamente un horario del ministerio. | `204`, `401`, `403`, `404` |

## 3. Reglas de Dominio (`ServiceSchedule`)

Implementadas en [ServiceSchedule.cs](../../backend/src/ChurchPlatform.Domain/Schedules/ServiceSchedule.cs) y [ScheduleEnums.cs](../../backend/src/ChurchPlatform.Domain/Schedules/ScheduleEnums.cs):

- `DayOfWeek`: entero `0` (Domingo) a `6` (Sábado), alineado con `System.DayOfWeek` y `Date.prototype.getDay()`.
- `StartTime` y `EndTime`: formato `HH:mm` serializado sobre `TimeOnly`. Cuando `EndTime` está presente, debe ser estrictamente posterior a `StartTime` y `DurationMinutes` se calcula automáticamente como `(EndTime - StartTime).TotalMinutes`.
- `DurationMinutes`: rango válido entre `15` y `720` minutos (por defecto `90` cuando no hay `EndTime`).
- `Modality`: `InPerson` (Presencial), `Online` (Virtual / Zoom) o `Hybrid` (Híbrido).
- `MeetingUrl`: opcional; cuando se proporciona, se exige URI absoluta con esquema `http` o `https` (máximo 1000 caracteres).
- Errores de validación y dominio se serializan bajo RFC 7807 (`ProblemDetails`) mediante `GlobalExceptionHandler` y `ApiControllerBase`.
