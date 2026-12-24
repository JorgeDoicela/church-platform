# Visión General de Arquitectura

## 1. Propósito del Sistema

**Church Platform** centraliza la operación digital de los distintos ministerios de la iglesia y la difusión pública de contenidos (portada institucional, transmisiones en vivo, catálogo de sermones e información de visita) bajo una única plataforma extensible con control de acceso granular (RBAC contextual). Cada ministerio opera sobre su propio dominio funcional manteniendo un núcleo común de identidad, autorización y observabilidad.

## 2. Decisiones Arquitectónicas Principales

| Decisión | Elección | Justificación técnica |
| :--- | :--- | :--- |
| Arquitectura Backend | **Clean Architecture pura (.NET 10)** | Aislamiento estricto en 4 proyectos (`Domain`, `Application`, `Infrastructure`, `Api`) verificado en tiempo de compilación, evitando acoplar reglas de negocio al ORM o a HTTP. |
| Arquitectura Frontend | **Feature-Based Architecture pura (Angular 21)** | Separación nativa en `core/`, `shared/` y `features/` con carga diferida (`lazy loading`) por módulo, estado nativo con Signals y detección de cambios Zoneless. |
| Persistencia Relacional | **PostgreSQL 17 con schemas por dominio** | Uso de schemas separados (`identity`, `communications`, `broadcasting`, `sermons` y futuros ministerios) dentro de una única instancia transaccional ACID. |
| Almacenamiento Multimedia Temporal | **Disco efímero local con limpieza horaria** | Para trabajos de transformación de video y audio (corte, alineación, normalización), `LocalEphemeralFileStorageService` almacena archivos en `Storage:RootPath` con purga automática mediante `EphemeralStorageCleanupService` (`BackgroundService` + `PeriodicTimer`), detrás de `IFileStorageService`. |
| Almacenamiento de Imágenes Públicas | **Disco persistente local en WebP optimizado** | `PublicWebpImageStorageService` (`IPublicImageStorageService`) valida magic bytes (PNG/JPG/WebP/GIF), redimensiona y convierte portadas de sermones y series a WebP mediante FFmpeg en `PublicMedia:RootPath` (servido directamente por Nginx en producción bajo `/images/uploads/`). |
| Procesamiento Pesado | **`Channel<T>` + `BackgroundService` nativos + FFmpeg** | Desacopla el corte de videos, alineación de audio, normalización por lotes EBU R128 y descargas externas del ciclo HTTP sin colas externas ni tablas adicionales. |
| Autenticación y Control de Acceso | **JWT + Passkeys/WebAuthn (FIDO2) + RBAC contextual** | Permite autenticación con contraseña o biometría sin contraseña, y asigna permisos atómicos con alcance por `ministryId` sin hardcodear nombres de roles en el código. |
| Protección de Endpoints Públicos | **Rate Limiting nativo ASP.NET Core + RFC 7807** | Limita telemetría (`public-telemetry`) y envío de oraciones (`public-prayers`) por IP resuelta con `X-Forwarded-For`, devolviendo errores estandarizados en `application/problem+json`. |

## 3. Diagrama de Arquitectura Integrada

```mermaid
flowchart LR
    subgraph PublicUI ["Frontend Público (Angular 21)"]
        Landing["Landing (/)"]
        LiveUI["Visor En Vivo (/envivo)"]
        SermonsUI["Catálogo Sermones (/sermones)"]
        VisitUI["Visítanos (/visitanos)"]
    end

    subgraph AdminUI ["Frontend Administrativo (MainShell + RBAC)"]
        AuthUI["Auth (/auth/login)"]
        SecurityUI["Security / Passkeys (/security)"]
        CommsUI["Communications (/communications)"]
        BroadcastUI["Broadcasting (/broadcasting)"]
        SermonsAdminUI["Sermons Admin (/sermons)"]
    end

    subgraph Backend ["Backend (.NET 10 - Clean Architecture)"]
        Api["ChurchPlatform.Api (REST + RFC 7807 + RateLimit)"]
        App["ChurchPlatform.Application (Use Cases + DTOs + Ports)"]
        Dom["ChurchPlatform.Domain (Entities + Value Objects + Result)"]
        Infra["ChurchPlatform.Infrastructure (EF Core + Workers + FFmpeg + WebAuthn + YouTube API)"]
    end

    subgraph Data ["Infraestructura de Datos y Medios"]
        PG[("PostgreSQL 17 (identity, communications, broadcasting, sermons)")]
        TempDisk[("Disco Efímero Local (Storage:RootPath)")]
        PublicDisk[("Imágenes WebP Públicas (PublicMedia:RootPath)")]
    end

    Landing -->|"REST Público"| Api
    LiveUI -->|"REST Público + Telemetría"| Api
    SermonsUI -->|"REST Público"| Api
    AuthUI -->|"JWT / WebAuthn"| Api
    SecurityUI -->|"JWT / WebAuthn"| Api
    CommsUI -->|"REST + JWT + Streaming"| Api
    BroadcastUI -->|"REST + JWT"| Api
    SermonsAdminUI -->|"REST + JWT + Upload WebP"| Api

    Api --> App
    Api -.->|"Composición DI"| Infra
    App --> Dom
    Infra --> App
    Infra --> PG
    Infra --> TempDisk
    Infra --> PublicDisk
```

## 4. Documentos Relacionados

- [Backend: Clean Architecture](02-backend-clean-architecture.md)
- [Frontend: Feature-Based Architecture](03-frontend-feature-based.md)
- [Seguridad y RBAC](../02-backend-servicios/01-seguridad-y-rbac.md)
- [Modelo de Datos](../03-base-de-datos/01-modelo-de-datos.md)
- [Entorno Local, Variables y Despliegue](../05-despliegue-y-operaciones/01-entorno-local-y-variables.md)
