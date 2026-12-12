# Church Platform

Plataforma web modular para la gestión operativa de los ministerios de la iglesia. Implementa un backend en **.NET 10** bajo **Clean Architecture** pura, un frontend en **Angular 21** bajo **Feature-Based Architecture** pura, persistencia relacional en **PostgreSQL**, almacenamiento efímero local con limpieza automática para transformación de multimedia y autorización granular basada en permisos con alcance por ministerio (**RBAC contextual**).

La fase inicial cubre el núcleo de autenticación/RBAC (`Identity`) y el primer módulo operativo correspondiente al Ministerio de Comunicación (`Communications`): coordinación de tareas, subida temporal de archivos por streaming, corte de video, alineación de audio con normalización de sonoridad y descarga de recursos externos procesados en segundo plano con `BackgroundService` (`Channel<T>`) y FFmpeg.

## Requisitos Previos

- **.NET SDK:** >= 10.0
- **Node.js:** >= 22.0 (probado en v24) y **npm** >= 10.0
- **Docker y Docker Compose:** para PostgreSQL 17 en entorno local
- **FFmpeg:** disponible en el `PATH` del sistema (o ruta configurada en `MEDIA_FFMPEG_PATH`) para ejecutar trabajos de corte de video y alineación de audio

## Inicio Rápido

1. Clonar el repositorio y crear el archivo de variables de entorno local:

```bash
git clone <url-del-repositorio>
cd church-platform
cp .env.example .env
```

2. Levantar la infraestructura local (PostgreSQL 17):

```bash
docker compose up -d
```

3. Restaurar y compilar backend y frontend:

```bash
dotnet restore backend/ChurchPlatform.sln
cd frontend && npm install
```

## Comandos Principales

| Área | Acción | Comando |
| :--- | :--- | :--- |
| Infraestructura | Iniciar PostgreSQL | `docker compose up -d` |
| Backend (.NET 10) | Compilar solución | `dotnet build backend/ChurchPlatform.sln` |
| Backend (.NET 10) | Ejecutar pruebas unitarias | `dotnet test backend/ChurchPlatform.sln` |
| Backend (.NET 10) | Ejecutar API en desarrollo | `dotnet run --project backend/src/ChurchPlatform.Api` |
| Frontend (Angular 21) | Servidor de desarrollo | `npm --prefix frontend start` |
| Frontend (Angular 21) | Compilación de producción | `npm --prefix frontend run build` |

## Estructura Macro del Repositorio

```text
church-platform/
├── .env.example              # Plantilla de variables de entorno (sin secretos reales)
├── .gitignore                # Exclusiones de control de versiones
├── docker-compose.yml        # Servicio local: PostgreSQL 17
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
│       └── features/         # Módulos lazy-loaded por ministerio (communications, auth)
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
- [Modelo de Datos PostgreSQL](docs/03-base-de-datos/01-modelo-de-datos.md)
- [Entorno Local y Variables de Configuración](docs/05-despliegue-y-operaciones/01-entorno-local-y-variables.md)

## Seguridad y Licencia

No versionar archivos `.env`, llaves privadas, contraseñas ni certificados en este repositorio. Las credenciales locales deben permanecer únicamente en `.env` o en `dotnet user-secrets`. La licencia del proyecto se definirá antes de la primera publicación estable.
