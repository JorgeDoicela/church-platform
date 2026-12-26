# Frontend Web: Landing Pública, Auth y Seguridad (Angular 21)

## 1. Feature `landing` (`/`)

Implementada en [frontend/src/app/features/landing](../../frontend/src/app/features/landing) como portada pública institucional cargada de forma diferida mediante `LANDING_ROUTES` ([landing.routes.ts](../../frontend/src/app/features/landing/landing.routes.ts)).

- **Contenedor:** [LandingPageComponent](../../frontend/src/app/features/landing/pages/landing.page.ts) integra `TopNavbarComponent` en modo `smart-hide` (ocultamiento inteligente con histeresis asimétrica, revelado al acercar el cursor al borde superior y altura fija sin contracción) con variante `glass`, `elevatedOnScroll`, `scrollSpy` para secciones internas, banner superior automático cuando existe transmisión en vivo (consultado vía [PublicBroadcastActiveService](../../frontend/src/app/shared/broadcasts/public-broadcast-active.service.ts) con caché `shareReplay` de 30 s), menú de usuario autenticado (`PUBLIC_USER_MENU_ITEMS`) y selector de tema.
- **Datos dinámicos de portada:** Consulta primero `GET /api/public/sermons/featured?recentCount=3` para poblar la prédica destacada y sermones recientes con enlaces a `/sermones/:slug`; si no hay sermones publicados, usa como respaldo `/api/public/broadcasts/archive?page=1&pageSize=4` y finalmente `DEFAULT_LANDING_CONTENT`.
- **Componente compartido `TopNavbarComponent`:** Modularizado en [frontend/src/app/shared/components/top-navbar](../../frontend/src/app/shared/components/top-navbar) (`top-navbar.component.ts`, `top-navbar-item.component.ts`, `top-navbar-announcement.component.ts`, `top-navbar-search.component.ts`, `top-navbar-user-menu.component.ts`, `top-navbar.icons.ts`, `top-navbar.presets.ts`, `top-navbar.utils.ts`, `top-navbar.models.ts` y pruebas en `top-navbar.component.spec.ts`). Soporta:
  - Comportamientos `sticky`, `smart-hide`, `fixed` y `static`, con altura estable por defecto (`compactOnScroll = false`) y densidades `sm` / `md` / `lg`.
  - Variantes visuales `surface`, `glass`, `transparent` y `solid-dark`, alineación `between` / `center` / `start` y breakpoint móvil configurable (`md` / `lg` / `xl`).
  - Ítems de navegación `route`, `anchor` (con `scrollSpy` y desplazamiento suave compensado), `external`, `action` y `group` (dropdown en escritorio y acordeón en móvil).
  - Barra de anuncios descartable (`announcement`), búsqueda integrada (`search`), acciones declarativas (`actions`), menú de perfil de usuario (`user` + `userMenuItems`), toggle de sidebar (`showSidebarToggle`) y slots de proyección (`[navbarStart]`, `[navbarBrand]`, `[navbarCenter]`, `[navbarActions]`, `[navbarEnd]`, `[navbarMobileFooter]`, `[navbarSubbar]`).
- **Contenido tipado:** [landing.content.ts](../../frontend/src/app/features/landing/data/landing.content.ts) (`DEFAULT_LANDING_CONTENT`) y [landing.models.ts](../../frontend/src/app/features/landing/models/landing.models.ts).
- **Componentes presentacionales:** `LandingHeroComponent`, `InvolvementCardsComponent`, `FeaturedSermonCardComponent`, `EventsGridComponent`, `QuoteBannerComponent`, `RecentSermonsGridComponent`, `VisitSectionComponent` (con selector **Mapa 3D | Google Maps** y carga diferida `@defer (on viewport)` del componente compartido [VisitMap3dComponent](../../frontend/src/app/shared/components/visit-map-3d/visit-map-3d.component.ts) usando `maplibre-gl` + OpenFreeMap + edificios 3D de Overture Maps vía `pmtiles`, cargando `maplibre-gl.css` y `maplibre-gl-worker.mjs` bajo demanda desde `/assets/maplibre`) y `LandingFooterComponent`.
- **Metadatos sociales y SEO (`index.html` y `public/`):** [index.html](../../frontend/src/index.html) declara metadatos Open Graph (`og:*`), Twitter Card (`summary_large_image`), etiqueta canónica (`https://ibss-ec.com/`), iconos PNG (`apple-touch-icon.png`, `favicon-32x32.png`, `icon-192.png`, `icon-512.png`), manifiesto ([site.webmanifest](../../frontend/public/site.webmanifest)), datos estructurados `Schema.org` (`Church`) y tarjeta social oficial de 1200x630 px ([og-image.jpg](../../frontend/public/images/brand/og-image.jpg)) con el logo institucional a color, complementados con [robots.txt](../../frontend/public/robots.txt) y [sitemap.xml](../../frontend/public/sitemap.xml).

## 2. Feature `auth` (`/auth/login`, `/auth/forgot-password`, `/auth/reset-password`)

Implementada en [frontend/src/app/features/auth](../../frontend/src/app/features/auth) mediante `AUTH_ROUTES` ([auth.routes.ts](../../frontend/src/app/features/auth/auth.routes.ts)).

- [LoginPageComponent](../../frontend/src/app/features/auth/pages/login.page.ts): permite iniciar sesión mediante correo o nombre de usuario y contraseña (`AuthService.login`) o mediante Passkeys / WebAuthn (`WebAuthnService`).
- [ForgotPasswordPageComponent](../../frontend/src/app/features/auth/pages/forgot-password.page.ts): solicita el envío del correo de recuperación (`POST /api/auth/forgot-password`).
- [ResetPasswordPageComponent](../../frontend/src/app/features/auth/pages/reset-password.page.ts): valida el token recibido por enlace y actualiza la contraseña (`POST /api/auth/reset-password`).

## 3. Feature `security` (`/security`)

Implementada en [frontend/src/app/features/security](../../frontend/src/app/features/security) y protegida por `authGuard` mediante `SECURITY_ROUTES` ([security.routes.ts](../../frontend/src/app/features/security/security.routes.ts)).

- [SecurityPasskeysPageComponent](../../frontend/src/app/features/security/pages/security-passkeys.page.ts): permite al usuario autenticado registrar nuevas llaves de acceso biométricas o FIDO2, listar sus dispositivos registrados, renombrarlos y revocarlos consumiendo [WebAuthnService](../../frontend/src/app/core/auth/webauthn.service.ts).
- **Invitación post-login (`PasskeyEnrollmentPromptComponent`):** [MainShellComponent](../../frontend/src/app/core/layout/main-shell.component.ts) detecta inicios de sesión recientes con contraseña (`AuthService.consumePasswordLoginFlag()`); si el navegador soporta WebAuthn, el usuario no tiene llaves registradas (`listPasskeys().length === 0`) y no descartó el aviso (`cp_passkey_prompt_dismissed_<userId>`), presenta [PasskeyEnrollmentPromptComponent](../../frontend/src/app/core/auth/passkey-enrollment-prompt.component.ts) (validado en `passkey-enrollment-prompt.component.spec.ts`) para registrar su dispositivo en ese momento o posponerlo.

## 4. Feature `forbidden` (`/forbidden`)

Implementada en [forbidden.page.ts](../../frontend/src/app/features/forbidden/forbidden.page.ts). Se muestra cuando `permissionGuard` deniega acceso a una ruta protegida por falta de permisos contextuales.
