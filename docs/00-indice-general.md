# Índice General de Documentación Técnica

Catálogo maestro de la documentación técnica de **Church Platform** bajo el estándar Docs-as-Code.

[Volver al README](../README.md)

---

## 01 - Arquitectura

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Visión General](01-arquitectura/01-vision-general.md) | Propósito del sistema, decisiones arquitectónicas globales y diagrama de componentes integrados. |
| [02 - Backend Clean Architecture](01-arquitectura/02-backend-clean-architecture.md) | Estructura en 4 capas en .NET 10, reglas de dependencia, patrón Result y procesamiento asíncrono de medios. |
| [03 - Frontend Feature-Based](01-arquitectura/03-frontend-feature-based.md) | Estructura `core/`, `shared/` y `features/` en Angular 21 con Signals, Zoneless y Design Tokens CSS. |

## 02 - Backend y Servicios

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Seguridad y RBAC](02-backend-servicios/01-seguridad-y-rbac.md) | Modelo de permisos atómicos con alcance por ministerio, flujo JWT y políticas de ASP.NET Core. |
| [02 - Módulo Comunicación (API y Jobs)](02-backend-servicios/02-modulo-comunicacion-api.md) | Especificación de endpoints REST, códigos HTTP, RFC 7807 y ejecución en segundo plano de FFmpeg mediante `Channel<T>` y `BackgroundService`. |
| [03 - Módulo Broadcasting (Lives, Analíticas y Oraciones)](02-backend-servicios/03-modulo-broadcasting-api.md) | Contratos REST públicos y RBAC, validación multiplataforma (`BroadcastUrl`), polling YouTube Data API v3, telemetría anónima y peticiones de oración. |
| [04 - Módulo Sermones (Catálogo y Series API)](02-backend-servicios/04-modulo-sermones-api.md) | Endpoints públicos y administrativos RBAC para gestión de sermones, series bíblicas, resolución de video (`SermonMediaUrl`) y conteo de vistas. |

## 03 - Base de Datos

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Modelo de Datos PostgreSQL](03-base-de-datos/01-modelo-de-datos.md) | Diagrama entidad-relación, schemas (`identity`, `communications`, `broadcasting` y `sermons`), diccionario de tablas, índices y políticas de borrado. |

## 04 - Frontend Web

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Módulo Comunicación UI](04-frontend-web/01-modulo-comunicacion-ui.md) | Rutas protegidas, servicios Signals, componentes presentacionales y sistema de diseño de la feature `communications`. |
| [02 - Landing Pública, Auth y Seguridad UI](04-frontend-web/02-landing-y-seguridad-ui.md) | Portada pública (`/`), flujo de autenticación (`/auth/login`) y gestión de Passkeys (`/security`). |
| [03 - Módulo Broadcasting y Visor En Vivo UI](04-frontend-web/03-modulo-broadcasting-y-live-ui.md) | Visor público `/envivo` (YouTube/Facebook/TikTok, `.ics`, oraciones), consola `/broadcasting` y dashboard SVG de analíticas. |
| [04 - Módulo Sermones UI (Catálogo Público y Panel)](04-frontend-web/04-modulo-sermones-ui.md) | Biblioteca pública `/sermones`, reproductor y notas en `/sermones/:slug`, consola administrativa `/sermons` e integración con portada. |
| [05 - Módulo Visítanos UI (`/visitanos`)](04-frontend-web/05-modulo-visitanos-ui.md) | Página pública independiente `/visitanos` con mapa dual Google/3D, horarios con próxima reunión y `.ics`, rutas por transporte y guía de primera visita. |

## 05 - Despliegue y Operaciones

| Documento | Descripción técnica |
| :--- | :--- |
| [01 - Entorno Local y Variables](05-despliegue-y-operaciones/01-entorno-local-y-variables.md) | Configuración nativa de PostgreSQL 17, `appsettings.json` + `dotnet user-secrets` (local), `/etc/church_platform/appsettings.Production.json` (producción), CI/CD y Lightsail. |
