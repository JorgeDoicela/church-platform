# Arquitectura Frontend: Feature-Based Architecture (Angular 21)

## 1. Principios Estructurales

La aplicación ubicada en [frontend/](../../frontend) implementa **Feature-Based Architecture pura** aprovechando las capacidades nativas de Angular 21:

- **Standalone Components** en el 100% de la aplicación (cero `NgModules`).
- **Zoneless Change Detection** (`provideZonelessChangeDetection()`) y `ChangeDetectionStrategy.OnPush` en todos los componentes.
- **Signals nativos** (`signal`, `computed`, `effect`, `input`, `output`) para gestión de estado local y compartido sin librerías externas de estado.
- **TypeScript estricto** (`strict: true`, cero uso de `any`).
- **Lazy Loading por ministerio** mediante `loadChildren` y `loadComponent`.

## 2. Estructura de Directorios (`frontend/src/app/`)

```text
frontend/src/app/
├── core/                            # Infraestructura global (singleton, carga única)
│   ├── auth/                        # AuthService, WebAuthnService (Signals) y modelos de sesión/passkeys
│   ├── rbac/                        # PermissionService, authGuard, permissionGuard, *appHasPermission
│   ├── interceptors/                # authInterceptor y problemDetailsInterceptor (RFC 7807)
│   ├── services/                    # ThemeService (claro/oscuro)
│   └── layout/                      # MainShellComponent (sidebar filtrado por permisos)
├── shared/                          # Design System reutilizable (cero lógica de negocio)
│   └── components/                  # TopNavbar, PageHeader, ScrollArea, StatusBadge, EmptyState, ErrorBanner
└── features/                        # 1 carpeta aislada por ministerio/flujo (100% lazy-loaded)
    ├── landing/                     # Portada pública editorial en /
    ├── live/                        # Visor público de transmisiones, archivo y oraciones en /en-vivo
    ├── auth/                        # Flujo de inicio de sesión (contraseña y Passkeys)
    ├── security/                    # Gestión de Passkeys / biometría en /security
    ├── forbidden/                   # Pantalla 403
    ├── broadcasting/                # Gestión de transmisiones, analíticas SVG y oraciones en /broadcasting
    └── communications/              # Ministerio de Comunicación
        ├── models/                  # Contratos TypeScript alineados con DTOs del backend
        ├── services/                # CommunicationsApiService y CommunicationsStateService
        ├── components/              # Componentes Dumb (BatchAudioNormalizer, VideoCutter, AudioAligner, MediaJobs, CoordinationBoard)
        ├── pages/                   # Smart container (CommunicationsWorkspacePageComponent)
        └── communications.routes.ts
```

## 3. Reglas de Aislamiento

1. `core/` solo se importa en `app.config.ts`, `app.routes.ts` y en servicios/componentes que requieran infraestructura transversal (autenticación, RBAC, tema).
2. `shared/` contiene únicamente componentes presentacionales puros (`input()` / `output()`), sin llamadas HTTP ni dependencias a `features/`.
3. Cada carpeta dentro de `features/` solo puede importar desde `core/`, `shared/` o desde sí misma. Queda prohibido importar archivos internos de otro ministerio.
4. Ningún componente debe superar las 400 líneas; cuando una vista crece, se descompone en subcomponentes en `components/`.

## 4. Sistema de Diseño, Estilos Globales y Accesibilidad

Los estilos globales están modularizados en `frontend/src/styles/` y ensamblados desde [frontend/src/styles.scss](../../frontend/src/styles.scss) para mantener toda la plataforma sincronizada sin duplicación de CSS en componentes:

- [_fonts.scss](../../frontend/src/styles/_fonts.scss): fuentes locales `Montserrat Variable` (encabezados y botones), `Inter Variable` (cuerpo y formularios) vía `@fontsource-variable/*` y `Pinyon Script` vía `@fontsource/pinyon-script` para acentos caligráficos (`.font-script`).
- [_tokens.scss](../../frontend/src/styles/_tokens.scss): única fuente de verdad para la paleta oficial (`#040f26`, `#73c6f0`, `#d9b158`, `#ffffff`), modo claro/oscuro (`[data-theme='dark']`), tipografía, espaciados, radios y sombras.
- [_base.scss](../../frontend/src/styles/_base.scss), [_components.scss](../../frontend/src/styles/_components.scss) y [_layout.scss](../../frontend/src/styles/_layout.scss): primitivas visuales globales (`.card`, `.btn-primary`, `.btn-secondary`, `.btn-gold`, `.btn-outline-light`, `.badge-*`, `.tabs`, `.form-stack`, `.grid-2`/`3`/`4`, `.stack*`).
- **Regla de contraste WCAG AA:** Sobre fondos claros se utiliza `.btn-primary` / `.btn-secondary`; sobre fondos oscuros (`#040f26`, sidebar o banners) es obligatorio utilizar `.btn-outline-light` para botones y `--brand-sky` (`#73c6f0`) para enlaces activos. Todos los controles mantienen `:focus-visible` y etiquetas ARIA/HTML asociadas.
