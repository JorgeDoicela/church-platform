# Church Platform

Plataforma web modular para la gestión operativa de los ministerios de la iglesia. Implementa un backend en **.NET 10** bajo **Clean Architecture** pura, un frontend en **Angular 21** bajo **Feature-Based Architecture** pura, persistencia relacional en **PostgreSQL**, almacenamiento efímero local con limpieza automática para transformación de multimedia y autorización granular basada en permisos con alcance por ministerio (**RBAC contextual**).

La plataforma cubre el núcleo de autenticación/RBAC (`Identity`), el módulo operativo del Ministerio de Comunicación (`Communications`: coordinación de tareas, subida temporal por streaming, corte de video, alineación y normalización de audio con `BackgroundService`/`Channel<T>` y FFmpeg) y el módulo de Transmisiones en Vivo (`Broadcasting`: cultos multiplataforma YouTube/Facebook/TikTok/Instagram/Vimeo, visor público `/en-vivo`, analíticas híbridas con YouTube Data API v3, telemetría anónima y peticiones de oración).

## Requisitos Previos

- **.NET SDK:** >= 10.0
- **Node.js:** >= 22.0 (probado en v24) y **npm** >= 10.0
- **PostgreSQL:** >= 17 instalado nativamente en el equipo local
- **FFmpeg:** disponible en el `PATH` del sistema (o ruta configurada en `MediaProcessing:FfmpegPath`) para ejecutar trabajos de corte de video y alineación de audio

## Inicio Rápido

1. Clonar el repositorio y configurar los secretos locales del backend con `dotnet user-secrets` (PostgreSQL 17 nativo + clave JWT):

```bash
git clone <url-del-repositorio>
cd church-platform
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5433;Database=church_platform;Username=<usuario>;Password=<contraseña>" --project backend/src/ChurchPlatform.Api
dotnet user-secrets set "Jwt:SecretKey" "<clave-aleatoria-minimo-32-caracteres>" --project backend/src/ChurchPlatform.Api
```

2. Verificar que PostgreSQL 17 esté activo localmente y aplicar migraciones de base de datos:

```bash
dotnet ef database update --project backend/src/ChurchPlatform.Infrastructure --startup-project backend/src/ChurchPlatform.Api
```

3. Restaurar y compilar backend y frontend:

```bash
dotnet restore backend/ChurchPlatform.sln
cd frontend && npm install
```

## Comandos Principales

| Área | Acción | Comando |
| :--- | :--- | :--- |
| Base de datos | Aplicar migraciones EF Core | `dotnet ef database update --project backend/src/ChurchPlatform.Infrastructure --startup-project backend/src/ChurchPlatform.Api` |
| Backend (.NET 10) | Compilar solución | `dotnet build backend/ChurchPlatform.sln` |
| Backend (.NET 10) | Ejecutar pruebas unitarias | `dotnet test backend/ChurchPlatform.sln` |
| Backend (.NET 10) | Ejecutar API en desarrollo | `dotnet run --project backend/src/ChurchPlatform.Api` |
| Frontend (Angular 21) | Servidor de desarrollo | `npm --prefix frontend start` |
| Frontend (Angular 21) | Compilación de producción | `npm --prefix frontend run build` |

## Estructura Macro del Repositorio

```text
church-platform/
├── .github/                  # Workflows de CI y despliegue (ci.yml, deploy-lightsail.yml)
├── .gitignore                # Exclusiones de control de versiones
├── deploy/                   # Manifiestos de producción (systemd, Nginx y plantilla appsettings.Production.example.json)
├── scripts/                  # Utilidades operativas (ej. conversión de assets a WebP)
├── README.md                 # Guía operativa de entrada del repositorio
├── backend/                  # Solución .NET 10 (Clean Architecture en 4 capas)
│   ├── ChurchPlatform.sln
│   ├── Directory.Build.props
│   ├── src/
│   │   ├── ChurchPlatform.Domain/
│   │   ├── ChurchPlatform.Application/
│   │   ├── ChurchPlatform.Infrastructure/
│   │   └── ChurchPlatform.Api/
│   └── tests/
│       └── ChurchPlatform.Domain.UnitTests/
├── frontend/                 # Aplicación Angular 21 (Feature-Based Architecture)
│   └── src/app/
│       ├── core/             # Auth, RBAC, interceptores, tema, layout shell
│       ├── shared/           # Componentes UI presentacionales reutilizables
│       └── features/         # Módulos lazy-loaded (landing, live, auth, security, forbidden, communications, broadcasting)
└── docs/                     # Documentación técnica Docs-as-Code
    ├── 00-indice-general.md
    ├── 01-arquitectura/
    ├── 02-backend-servicios/
    ├── 03-base-de-datos/
    ├── 04-frontend-web/
    └── 05-despliegue-y-operaciones/
```

## Documentación Técnica

La documentación completa se mantiene bajo el estándar Docs-as-Code con taxonomía jerárquica numérica:

- [Documentación Técnica Completa](docs/00-indice-general.md)
- [Visión General de Arquitectura](docs/01-arquitectura/01-vision-general.md)
- [Backend: Clean Architecture (.NET 10)](docs/01-arquitectura/02-backend-clean-architecture.md)
- [Frontend: Feature-Based Architecture (Angular 21)](docs/01-arquitectura/03-frontend-feature-based.md)
- [Seguridad y Modelo RBAC](docs/02-backend-servicios/01-seguridad-y-rbac.md)
- [Especificación API: Módulo Communications](docs/02-backend-servicios/02-modulo-comunicacion-api.md)
- [Especificación API: Módulo Broadcasting (Lives, Analíticas y Oraciones)](docs/02-backend-servicios/03-modulo-broadcasting-api.md)
- [Modelo de Datos PostgreSQL](docs/03-base-de-datos/01-modelo-de-datos.md)
- [Módulo Comunicación UI (Angular 21)](docs/04-frontend-web/01-modulo-comunicacion-ui.md)
- [Landing Pública, Auth y Seguridad UI (Angular 21)](docs/04-frontend-web/02-landing-y-seguridad-ui.md)
- [Módulo Broadcasting y Visor En Vivo UI (Angular 21)](docs/04-frontend-web/03-modulo-broadcasting-y-live-ui.md)
- [Entorno Local y Variables de Configuración](docs/05-despliegue-y-operaciones/01-entorno-local-y-variables.md)

## Seguridad y Licencia

No versionar contraseñas, llaves privadas, certificados ni archivos de secretos en este repositorio. El archivo `appsettings.json` contiene únicamente estructura y valores por defecto no sensibles; las credenciales reales deben permanecer en `dotnet user-secrets` (desarrollo local) o en `/etc/church-platform/appsettings.Production.json` (`root:churchapp`, permisos `640`, producción). La licencia del proyecto se definirá antes de la primera publicación estable.
