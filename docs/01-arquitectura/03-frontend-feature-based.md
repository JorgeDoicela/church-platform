# Arquitectura Frontend: Feature-Based Architecture (Angular 21)

## 1. Principios Estructurales

La aplicación ubicada en [frontend/](../../frontend) implementa **Feature-Based Architecture pura** aprovechando las capacidades nativas de Angular 21:

- **Standalone Components** en el 100% de la aplicación (cero `NgModules`).
- **Zoneless Change Detection** (`provideZonelessChangeDetection()`) y `ChangeDetectionStrategy.OnPush` en todos los componentes.
- **Signals nativos** (`signal`, `computed`, `effect`, `input`, `output`) para gestión de estado local y compartido sin librerías externas de estado.
- **TypeScript estricto** (`strict: true`, cero uso de `any`).
- **Lazy Loading por módulo/ministerio** mediante `loadChildren` y `loadComponent`.
- **Pruebas unitarias** con **Vitest** (`npm --prefix frontend test`).

## 2. Estructura de Directorios (`frontend/src/app/`)

```text
frontend/src/app/
├── app.config.ts                    # Zoneless, Router y HttpClient con interceptores
├── app.routes.ts                    # Mapa maestro de rutas públicas y administrativas
├── core/                            # Infraestructura global (singleton, carga única)
│   ├── auth/                        # AuthService, WebAuthnService, PasskeyEnrollmentPromptComponent y modelos
│   ├── rbac/                        # PermissionService, authGuard, permissionGuard, *appHasPermission, permisos
│   ├── interceptors/                # authInterceptor y problemDetailsInterceptor (RFC 7807)
│   ├── services/                    # ThemeService (claro/oscuro)
│   └── layout/                      # MainShellComponent (sidebar filtrado dinámicamente por permisos)
├── shared/                          # Design System reutilizable y cachés públicas compartidas
│   ├── broadcasts/                  # PublicBroadcastActiveService (caché shareReplay 30s de /public/broadcasts/active)
│   ├── schedules/                   # PublicSchedulesService (caché shareReplay), modelos y utilidades de horarios
│   └── components/
│       ├── top-navbar/              # Barra de navegación modular (smart-hide, glass, search, user-menu, announcement)
│       ├── visit-map-3d/            # Mapa 3D reutilizable (maplibre-gl + OpenFreeMap + Overture Maps vía pmtiles)
│       ├── loader/                  # Indicador de carga reutilizable
│       ├── page-header.component.ts
│       ├── scroll-area.component.ts
│       ├── status-badge.component.ts
│       ├── empty-state.component.ts
│       └── error-banner.component.ts
└── features/                        # 1 carpeta aislada por módulo/ministerio (100% lazy-loaded)
    ├── landing/                     # Portada pública editorial en /
    ├── live/                        # Visor público de transmisiones, archivo y oraciones en /envivo y /envivo/:slug
    ├── sermons/                     # Catálogo público de sermones y visor de detalle en /sermones y /sermones/:slug
    ├── visit/                       # Guía pública de primera visita, horarios y mapa dual en /visitanos
    ├── auth/                        # Flujo de acceso y recuperación de contraseña en /auth/*
    ├── security/                    # Gestión de Passkeys / biometría en /security
    ├── forbidden/                   # Pantalla 403 en /forbidden
    ├── communications/              # Ministerio de Comunicación en /communications
    ├── broadcasting/                # Consola de transmisiones, analíticas SVG y oraciones en /broadcasting
    ├── sermons-admin/               # Consola administrativa de sermones y series en /sermons
    └── schedules-admin/             # Consola administrativa de horarios semanales en /schedules
```

## 3. Mapa Maestro de Rutas (`app.routes.ts`)

Definido en [app.routes.ts](../../frontend/src/app/app.routes.ts):

| Ruta | Shell / Layout | Guards | Permisos requeridos | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `/` | Público (`TopNavbar`) | Ninguno | Público | `features/landing` |
| `/envivo`, `/envivo/:slug` | Público (`TopNavbar`) | Ninguno | Público | `features/live` |
| `/sermones`, `/sermones/:slug` | Público (`TopNavbar`) | Ninguno | Público | `features/sermons` |
| `/visitanos` | Público (`TopNavbar`) | Ninguno | Público | `features/visit` |
| `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | Standalone | Ninguno | Público | `features/auth` |
| `/forbidden` | Standalone | Ninguno | Público | `features/forbidden` |
| `/communications` | `MainShellComponent` (lazy) | `authGuard` + `permissionGuard` | `communications:projects:read` o `communications:tasks:read` | `features/communications` |
| `/broadcasting` | `MainShellComponent` (lazy) | `authGuard` + `permissionGuard` | `lives:read`, `lives:manage` o `analytics:read` | `features/broadcasting` |
| `/sermons` | `MainShellComponent` (lazy) | `authGuard` + `permissionGuard` | `sermons:catalog:read` o `sermons:catalog:manage` | `features/sermons-admin` |
| `/schedules` | `MainShellComponent` (lazy) | `authGuard` + `permissionGuard` | `schedules:catalog:read` o `schedules:catalog:manage` | `features/schedules-admin` |
| `/security` | `MainShellComponent` (lazy) | `authGuard` | Usuario autenticado | `features/security` |
| `**` | Redirección | — | Redirige a `/` | — |

## 4. Reglas de Aislamiento e Interceptores HTTP

1. `core/` solo se importa en `app.config.ts`, `app.routes.ts` y en servicios o componentes que requieran infraestructura transversal (autenticación, RBAC, tema).
2. `shared/` aloja componentes presentacionales puros (`input()` / `output()`) y servicios de lectura pública compartidos con caché (`PublicBroadcastActiveService`, `PublicSchedulesService`), sin dependencias hacia `features/`.
3. Cada carpeta dentro de `features/` solo puede importar desde `core/`, `shared/` o desde sí misma. Queda prohibido importar archivos internos de otra feature.
4. Ningún componente debe superar las 400 líneas; cuando una vista crece, se descompone en subcomponentes dentro de `components/`.
5. **Interceptores funcionales ([http.interceptors.ts](../../frontend/src/app/core/interceptors/http.interceptors.ts)):** `authInterceptor` adjunta `Authorization: Bearer <token>` a las solicitudes autenticadas; `problemDetailsInterceptor` cierra la sesión automáticamente ante HTTP `401` fuera de `/auth/login` o `/auth/passkeys/login`, y normaliza errores RFC 7807 y de red a `ProblemDetailsError` en español.

## 5. Sistema de Diseño, Dependencias y Accesibilidad

Los estilos globales están modularizados en `frontend/src/styles/` y ensamblados desde [frontend/src/styles.scss](../../frontend/src/styles.scss):

- [_fonts.scss](../../frontend/src/styles/_fonts.scss): fuentes locales `Montserrat Variable` (encabezados y botones), `Inter Variable` (cuerpo y formularios) vía `@fontsource-variable/*` y `Pinyon Script` vía `@fontsource/pinyon-script` para acentos caligráficos (`.font-script`).
- [_tokens.scss](../../frontend/src/styles/_tokens.scss): única fuente de verdad para la paleta oficial (`#040f26`, `#73c6f0`, `#d9b158`, `#ffffff`), modo claro/oscuro (`[data-theme='dark']`), tipografía, glassmorphism, espaciados, radios y sombras.
- [_base.scss](../../frontend/src/styles/_base.scss), [_components.scss](../../frontend/src/styles/_components.scss) y [_layout.scss](../../frontend/src/styles/_layout.scss): primitivas visuales globales (`.card`, `.btn-primary`, `.btn-secondary`, `.btn-gold`, `.btn-outline-light`, `.badge-*`, `.tabs`, `.form-stack`, `.grid-2`/`3`/`4`, `.stack*`).
- **Dependencias aprobadas en `frontend/package.json`:** Angular 21 (`@angular/*`), `rxjs`, `@fontsource-variable/inter`, `@fontsource-variable/montserrat`, `@fontsource/pinyon-script` (solo subsets `latin`/`latin-ext`), `maplibre-gl` y `pmtiles` (mapa 3D bajo `@defer (on viewport)` con `maplibre-gl.css` y `maplibre-gl-worker.mjs` servidos como assets diferidos desde `/assets/maplibre`).
- **Regla de contraste WCAG AA:** Sobre fondos claros se utiliza `.btn-primary` / `.btn-secondary`; sobre fondos oscuros (`#040f26`, sidebar o banners) es obligatorio utilizar `.btn-outline-light` para botones y `--brand-sky` (`#73c6f0`) para enlaces activos. Todos los controles mantienen `:focus-visible` y etiquetas ARIA/HTML asociadas.
