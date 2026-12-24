# Directrices del Proyecto — Church Platform

Este archivo define las reglas arquitectónicas y operativas obligatorias para cualquier agente que trabaje en el repositorio `church_platform`.

## 1. Stack y Arquitecturas Fijas (No Negociables)

| Frente | Tecnología | Arquitectura única |
| :--- | :--- | :--- |
| Backend | `.NET 10` | **Clean Architecture pura** (4 capas: `Domain`, `Application`, `Infrastructure`, `Api`) |
| Frontend | `Angular 21` | **Feature-Based Architecture pura** (`core/`, `shared/`, `features/`) |
| Base de datos | `PostgreSQL 17` | Schemas separados por dominio (`identity`, `communications`, futuros ministerios) |
| Multimedia | `FFmpeg` + Disco efímero local | Procesamiento en segundo plano con `Channel<T>` + `BackgroundService` nativos y limpieza horaria |

## 2. Reglas de Disciplina Técnica

1. **Cero herramientas no solicitadas:** Prohibido introducir librerías, colas externas, servicios Docker o frameworks CSS/UI adicionales sin autorización expresa del desarrollador.
2. **Backend (Clean Architecture):**
   - `ChurchPlatform.Domain` mantiene cero dependencias NuGet.
   - `ChurchPlatform.Application` no referencia `EntityFrameworkCore` ni `Npgsql`.
   - Toda autorización en controladores se declara mediante `[HasPermission("modulo:recurso:accion")]` con alcance por `ministryId`, nunca por nombres de rol.
   - Errores HTTP estandarizados bajo RFC 7807 (`ProblemDetails`).
3. **Frontend (Feature-Based Architecture):**
   - 100% Standalone Components, `ChangeDetectionStrategy.OnPush`, Zoneless y Signals nativos.
   - Cero `any` en TypeScript y cero librerías externas no aprobadas.
   - Cada ministerio vive aislado en `frontend/src/app/features/<ministerio>/` con lazy loading y nunca importa archivos internos de otro ministerio.
4. **Documentación viva:** Todo cambio de esquema de BD, endpoints, permisos RBAC o rutas del frontend debe sincronizarse en `docs/` (sin rutas absolutas ni emojis).

## 3. Skills Locales Disponibles

| Skill | Ruta | Cuándo activarla |
| :--- | :--- | :--- |
| `diseno-ui` | `.agents/skills/diseno-ui/SKILL.md` | En toda creación o modificación de vistas, componentes, estilos SCSS, tokens visuales, layouts o flujos de interacción del frontend. |
| `multimedia-streaming-ui` | `.agents/skills/multimedia-streaming-ui/SKILL.md` | En toda vista o componente que presente, reproduzca, filtre o gestione contenido multimedia (video, sermones, en vivo, series, replays, audio y galerías fotográficas) siguiendo patrones de plataformas de streaming. |
