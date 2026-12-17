# Frontend Web: Landing Pública, Auth y Seguridad (Angular 21)

## 1. Feature `landing` (`/`)

Implementada en [frontend/src/app/features/landing](../../frontend/src/app/features/landing) como portada pública institucional cargada de forma diferida mediante `LANDING_ROUTES` ([landing.routes.ts](../../frontend/src/app/features/landing/landing.routes.ts)).

- **Contenedor:** [LandingPageComponent](../../frontend/src/app/features/landing/pages/landing.page.ts) integra `TopNavbarComponent` (`smart-hide`, `compactOnScroll`, barra de progreso y selector de tema) y enlaza hacia `/auth/login` o `/communications` según `authService.isAuthenticated()`.
- **Contenido tipado:** [landing.content.ts](../../frontend/src/app/features/landing/data/landing.content.ts) (`DEFAULT_LANDING_CONTENT`) y [landing.models.ts](../../frontend/src/app/features/landing/models/landing.models.ts).
- **Componentes presentacionales:** `LandingHeroComponent`, `InvolvementCardsComponent`, `FeaturedSermonCardComponent`, `EventsGridComponent`, `QuoteBannerComponent`, `RecentSermonsGridComponent`, `VisitSectionComponent` y `LandingFooterComponent`.

## 2. Feature `auth` (`/auth/login`)

Implementada en [frontend/src/app/features/auth](../../frontend/src/app/features/auth) mediante `AUTH_ROUTES` ([auth.routes.ts](../../frontend/src/app/features/auth/auth.routes.ts)).

- [LoginPageComponent](../../frontend/src/app/features/auth/pages/login.page.ts): permite iniciar sesión mediante credenciales (`AuthService.login`) o mediante Passkeys / WebAuthn (`WebAuthnService`).

## 3. Feature `security` (`/security`)

Implementada en [frontend/src/app/features/security](../../frontend/src/app/features/security) y protegida por `authGuard` mediante `SECURITY_ROUTES` ([security.routes.ts](../../frontend/src/app/features/security/security.routes.ts)).

- [SecurityPasskeysPageComponent](../../frontend/src/app/features/security/pages/security-passkeys.page.ts): permite al usuario autenticado registrar nuevas llaves de acceso biométricas o FIDO2, listar sus dispositivos registrados, renombrarlos y revocarlos consumiendo [WebAuthnService](../../frontend/src/app/core/auth/webauthn.service.ts).
