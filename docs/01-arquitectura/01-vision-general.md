# Visión General de Arquitectura

## 1. Propósito del Sistema

**Church Platform** centraliza la operación digital de los distintos ministerios de la iglesia bajo una única plataforma extensible con control de acceso granular (RBAC contextual). Cada ministerio opera sobre su propio dominio funcional manteniendo un núcleo común de identidad, autorización y observabilidad.

## 2. Decisiones Arquitectónicas Principales

| Decisión | Elección | Justificación técnica |
| :--- | :--- | :--- |
| Arquitectura Backend | **Clean Architecture pura (.NET 10)** | Aislamiento estricto en 4 proyectos (`Domain`, `Application`, `Infrastructure`, `Api`) verificado en tiempo de compilación, evitando acoplar reglas de negocio al ORM o a HTTP. |
| Arquitectura Frontend | **Feature-Based Architecture pura (Angular 21)** | Separación nativa en `core/`, `shared/` y `features/` con carga diferida (`lazy loading`) por ministerio, estado nativo con Signals y detección de cambios Zoneless. |
| Persistencia Relacional | **PostgreSQL 17 con schemas por dominio** | Uso de schemas separados (`identity`, `communications`, `broadcasting` y futuros ministerios) dentro de una única instancia transaccional ACID. |
| Almacenamiento Multimedia | **Almacenamiento efímero local con limpieza horaria** | En la fase inicial los videos/audios solo se transforman y descargan (no se archivan permanentemente). `LocalEphemeralFileStorageService` guarda archivos temporales en disco con retención configurable y limpieza automática vía `BackgroundService` + `PeriodicTimer`, detrás de `IFileStorageService` para poder conectar almacenamiento externo en el futuro sin cambiar el dominio. |
| Procesamiento Pesado | **`Channel<T>` + `BackgroundService` nativos + FFmpeg** | Desacopla el corte de videos, alineación de audio y descargas externas del ciclo HTTP sin librerías de colas ni tablas adicionales en PostgreSQL. |
| Control de Acceso | **RBAC basado en permisos con alcance por ministerio** | Permite asignar roles distintos a un mismo usuario según el ministerio sin hardcodear nombres de roles en el código. |

## 3. Diagrama de Arquitectura Integrada

```mermaid
flowchart LR
    subgraph Client ["Frontend (Angular 21 - Feature-Based)"]
        Landing["Feature: Landing Pública (/)"]
        LiveUI["Feature: Visor En Vivo (/en-vivo)"]
        Shell["Core Shell + RBAC Guards"]
        SecurityUI["Feature: Security / Passkeys (/security)"]
        CommsUI["Feature: Communications (/communications)"]
        BroadcastUI["Feature: Broadcasting (/broadcasting)"]
    end

    subgraph Backend ["Backend (.NET 10 - Clean Architecture)"]
        Api["ChurchPlatform.Api (REST + RFC 7807 + RateLimit)"]
        App["ChurchPlatform.Application (Use Cases + DTOs)"]
        Dom["ChurchPlatform.Domain (Entities + Value Objects)"]
        Infra["ChurchPlatform.Infrastructure (EF Core + Workers + FFmpeg + YouTube API)"]
    end

    subgraph Data ["Infraestructura de Datos y Medios"]
        PG[("PostgreSQL 17 (identity, communications, broadcasting)")]
        Disk[("Disco Efímero Local (Retención automática)")]
    end

    LiveUI -->|"REST Público"| Api
    Shell --> SecurityUI
    Shell --> CommsUI
    Shell --> BroadcastUI
    SecurityUI -->|"REST + JWT / WebAuthn"| Api
    CommsUI -->|"REST + JWT + Streaming"| Api
    BroadcastUI -->|"REST + JWT"| Api
    Api --> App
    Api -.->|"Composición DI"| Infra
    App --> Dom
    Infra --> App
    Infra --> PG
    Infra --> Disk
```

## 4. Documentos Relacionados

- [Backend: Clean Architecture](02-backend-clean-architecture.md)
- [Frontend: Feature-Based Architecture](03-frontend-feature-based.md)
- [Seguridad y RBAC](../02-backend-servicios/01-seguridad-y-rbac.md)
- [Modelo de Datos](../03-base-de-datos/01-modelo-de-datos.md)
