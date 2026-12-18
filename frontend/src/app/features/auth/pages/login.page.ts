import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { WebAuthnService } from '../../../core/auth/webauthn.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorBannerComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './login.page.scss',
  template: `
    <div class="auth-split">
      <aside class="auth-visual" aria-label="Identidad Iglesia Bautista Soberano Señor">
        <img
          class="visual-image"
          src="/images/landing/community/12-biblia-pulpito-adoracion.webp"
          alt=""
          aria-hidden="true"
          decoding="async" />
        <div class="visual-scrim" aria-hidden="true"></div>

        <div class="visual-inner">
          <a routerLink="/" class="back-link-glass surface-glass">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <path d="M19 12H5m6 6-6-6 6-6" />
            </svg>
            <span>Volver al inicio</span>
          </a>

          <div class="visual-copy">
            <span class="visual-eyebrow">PORTAL DE MINISTERIOS</span>
            <h2 class="visual-heading">
              Sirviendo juntos
              <em class="visual-accent">para la gloria de Dios</em>
            </h2>
            <p class="visual-text">
              Plataforma interna de coordinación, recursos multimedia y gestión para líderes y servidores de la Iglesia
              Bautista Soberano Señor.
            </p>
          </div>
        </div>
      </aside>

      <main class="auth-panel">
        <div class="auth-topbar">
          <a
            routerLink="/"
            class="back-link-mobile"
            aria-label="Volver al inicio"
            title="Volver al inicio">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" aria-hidden="true">
              <path d="M19 12H5m6 6-6-6 6-6" />
            </svg>
          </a>

          <button
            type="button"
            class="icon-btn"
            (click)="themeService.toggle()"
            [attr.aria-label]="themeService.theme() === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'"
            [attr.title]="themeService.theme() === 'light' ? 'Modo oscuro' : 'Modo claro'">
            @if (themeService.theme() === 'light') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
              </svg>
            }
          </button>
        </div>

        <section class="auth-form-shell" aria-labelledby="login-heading">
          <div class="auth-header">
            <img
              class="auth-logo"
              src="/images/brand/logo.webp"
              alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
              width="58"
              height="68"
              decoding="async" />
            <h1 id="login-heading" class="auth-title">Iniciar sesión</h1>
            <p class="auth-subtitle">Accede a tus ministerios asignados en IBSS.</p>
          </div>

          <app-error-banner [message]="errorMessage()" />

          <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack" novalidate>
            <div class="field">
              <label for="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                class="auth-input"
                formControlName="email"
                placeholder="nombre@correo.com"
                autocomplete="email webauthn" />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <span class="field-error" role="alert">Ingresa un correo electrónico válido.</span>
              }
            </div>

            <div class="field">
              <label for="password">Contraseña</label>
              <div class="password-wrap">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  class="auth-input"
                  formControlName="password"
                  placeholder="Ingresa tu contraseña"
                  autocomplete="current-password" />
                <button
                  type="button"
                  class="password-toggle"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  [attr.aria-pressed]="showPassword()">
                  @if (showPassword()) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <path d="m1 1 22 22" />
                    </svg>
                  } @else {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </div>
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <span class="field-error" role="alert">Ingresa tu contraseña.</span>
              }
            </div>

            <button
              type="submit"
              class="btn btn-primary auth-submit"
              [disabled]="submitting() || passkeySubmitting()">
              @if (submitting()) {
                <app-loader mode="inline" size="xs" tone="inherit" label="Ingresando..." />
              } @else {
                Iniciar sesión
              }
            </button>
          </form>

          @if (passkeySupported) {
            <div class="auth-divider" role="separator">
              <span>o</span>
            </div>

            <button
              type="button"
              class="btn btn-secondary passkey-btn"
              [disabled]="submitting() || passkeySubmitting()"
              (click)="loginWithPasskey()">
              @if (passkeySubmitting()) {
                <app-loader mode="inline" size="xs" tone="inherit" label="Verificando biometría..." />
              } @else {
                <svg class="passkey-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
                  <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
                  <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
                  <path d="M2 12a10 10 0 0 1 18-6" />
                  <path d="M2 16h.01" />
                  <path d="M21.8 16c.2-2 .13-5.35 0-6" />
                  <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
                  <path d="M8.65 22c.21-.66.45-1.32.57-2" />
                  <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
                </svg>
                <span>Ingresar con huella o llave de acceso</span>
              }
            </button>
          }
        </section>

        <p class="auth-footer-note">Iglesia Bautista Soberano Señor · Acceso para servidores</p>
      </main>
    </div>
  `
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly webAuthnService = inject(WebAuthnService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly themeService = inject(ThemeService);

  private conditionalAbortController: AbortController | null = null;

  protected readonly passkeySupported = this.webAuthnService.isSupported();
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly passkeySubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.abortConditionalUi());
    void this.startConditionalPasskeyUi();
  }

  protected submit(): void {
    if (this.submitting() || this.passkeySubmitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.abortConditionalUi();
    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/communications']);
      },
      error: (err: ProblemDetailsError) => {
        this.submitting.set(false);
        this.errorMessage.set(err.detail || 'No se pudo iniciar sesión. Verifica tus credenciales.');
      }
    });
  }

  protected async loginWithPasskey(): Promise<void> {
    if (this.submitting() || this.passkeySubmitting()) {
      return;
    }

    this.abortConditionalUi();
    this.passkeySubmitting.set(true);
    this.errorMessage.set(null);

    try {
      const email = this.form.controls.email.valid ? this.form.controls.email.value : undefined;
      await this.webAuthnService.loginWithPasskey({ email });
      this.passkeySubmitting.set(false);
      void this.router.navigate(['/communications']);
    } catch (error) {
      this.passkeySubmitting.set(false);
      this.errorMessage.set(
        this.webAuthnService.extractErrorMessage(error, 'No se pudo iniciar sesión con biometría.')
      );
    }
  }

  private async startConditionalPasskeyUi(): Promise<void> {
    if (!this.passkeySupported) {
      return;
    }

    const available = await this.webAuthnService.isConditionalMediationAvailable();
    if (!available) {
      return;
    }

    this.conditionalAbortController = new AbortController();

    try {
      await this.webAuthnService.loginWithPasskey({
        mediation: 'conditional',
        signal: this.conditionalAbortController.signal
      });
      void this.router.navigate(['/communications']);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
    }
  }

  private abortConditionalUi(): void {
    if (this.conditionalAbortController) {
      this.conditionalAbortController.abort();
      this.conditionalAbortController = null;
    }
  }
}
