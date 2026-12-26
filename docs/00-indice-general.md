# Índice General de Documentación Técnica

Catálogo maestro de la documentación técnica de **Church Platform** bajo el estándar Docs-as-Code.

[Volver al README](../README.md)

---

## 01 - Arquitectura

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Visión General](01-arquitectura/01-vision-general.md) | Propósito del sistema, decisiones arquitectónicas globales y diagrama de componentes integrados. |
| [02 - Backend Clean Architecture](01-arquitectura/02-backend-clean-architecture.md) | Estructura en 4 capas en .NET 10, reglas de dependencia, patrón `Result<T>`, RFC 7807 y pruebas de dominio. |
| [03 - Frontend Feature-Based](01-arquitectura/03-frontend-feature-based.md) | Estructura `core/`, `shared/` y `features/` en Angular 21 con Signals, Zoneless, mapa maestro de rutas y Design Tokens CSS. |

## 02 - Backend y Servicios

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Seguridad y RBAC](02-backend-servicios/01-seguridad-y-rbac.md) | Autenticación JWT, Passkeys/WebAuthn (FIDO2), endpoints `/api/auth`, modelo de permisos con alcance por ministerio, caché RBAC y rate limiting. |
| [02 - Módulo Comunicación (API)](02-backend-servicios/02-modulo-comunicacion-api.md) | Especificación de endpoints REST de proyectos y tablero de coordinación de tareas del ministerio. |
| [03 - Módulo Broadcasting (Lives, Analíticas y Oraciones)](02-backend-servicios/03-modulo-broadcasting-api.md) | Contratos REST públicos y RBAC, validación multiplataforma (`BroadcastUrl`), polling YouTube Data API v3, telemetría anónima y peticiones de oración. |
| [04 - Módulo Sermones (Catálogo y Series API)](02-backend-servicios/04-modulo-sermones-api.md) | Endpoints públicos y administrativos RBAC para gestión de sermones, series bíblicas, resolución de video (`SermonMediaUrl`), carga WebP y conteo atómico de vistas. |
| [05 - Módulo Horarios (API Pública y Administrativa)](02-backend-servicios/05-modulo-horarios-api.md) | Endpoints públicos y administrativos RBAC para gestión, activación y reordenamiento de horarios semanales de reuniones y cultos. |

## 03 - Base de Datos

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Modelo de Datos PostgreSQL](03-base-de-datos/01-modelo-de-datos.md) | Diagrama entidad-relación completo (18 tablas en 5 schemas: `identity`, `communications`, `broadcasting`, `sermons` y `schedules`), diccionario de tablas, índices, políticas de borrado, migraciones y seeders. |

## 04 - Frontend Web

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Módulo Comunicación UI](04-frontend-web/01-modulo-comunicacion-ui.md) | Rutas protegidas, servicios Signals y catálogo de componentes de la feature `communications` (proyectos y tablero de coordinación). |
| [02 - Landing Pública, Auth y Seguridad UI](04-frontend-web/02-landing-y-seguridad-ui.md) | Portada pública (`/`), `TopNavbarComponent`, flujo de acceso y recuperación de contraseña (`/auth/*`) y gestión de Passkeys (`/security`). |
| [03 - Módulo Broadcasting y Visor En Vivo UI](04-frontend-web/03-modulo-broadcasting-y-live-ui.md) | Visor público `/envivo` (YouTube/Facebook/TikTok, oraciones), consola `/broadcasting` y dashboard SVG de analíticas. |
| [04 - Módulo Sermones UI (Catálogo Público y Panel)](04-frontend-web/04-modulo-sermones-ui.md) | Biblioteca pública `/sermones`, reproductor y notas en `/sermones/:slug`, consola administrativa `/sermons` e integración con portada. |
| [05 - Módulo Visítanos y Gestión de Horarios UI (`/visitanos` y `/schedules`)](04-frontend-web/05-modulo-visitanos-ui.md) | Página pública `/visitanos` conectada a `/api/public/schedules`, integración dinámica con portada y panel administrativo `/schedules` con reordenamiento y vista previa en vivo. |

## 05 - Despliegue y Operaciones

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Entorno Local, Variables y Despliegue](05-despliegue-y-operaciones/01-entorno-local-y-variables.md) | Configuración nativa de PostgreSQL 17, `appsettings.json` + `dotnet user-secrets` (local), `/etc/church_platform/appsettings.Production.json` (producción), CI/CD, Lightsail, Nginx, perfil de bajo consumo, pruebas y scripts auxiliares. |
| [02 - Migración a Servidor Compartido](05-despliegue-y-operaciones/02-migracion-servidor-compartido.md) | Guía paso a paso para respaldar, aprovisionar, migrar y convivir con otros proyectos en otro servidor Linux (puertos, vhosts Nginx sin `_`, PostgreSQL compartido, `sudoers` y GitHub Actions). |
