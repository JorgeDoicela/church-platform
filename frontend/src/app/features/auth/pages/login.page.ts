import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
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
    <div class="auth-page">
      <div class="auth-container">
        <main class="auth-card" [class.is-busy]="isBusy()" aria-labelledby="login-heading">
          @if (isBusy()) {
            <div class="auth-progress" role="progressbar" aria-label="Verificando credenciales">
              <div class="auth-progress-bar"></div>
            </div>
          }

          <div class="auth-grid">
            <section class="auth-brand-col">
              <a routerLink="/" class="brand-logo-link" aria-label="Ir al inicio de Iglesia Bautista Soberano Señor">
                <img
                  class="brand-logo"
                  [src]="logoUrl()"
                  alt="Iglesia Bautista Soberano Señor (IBSS)"
                  width="48"
                  height="56"
                  decoding="async" />
              </a>

              <h1 id="login-heading" class="auth-title">Inicia sesión</h1>
              <p class="auth-subtitle">Usa tu cuenta de Iglesia Bautista Soberano Señor</p>
            </section>

            <section class="auth-form-col">
              <app-error-banner [message]="errorMessage()" />

              <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form" novalidate>
                <div class="auth-fields">
                  <div class="field-group">
                    <div
                      class="floating-field"
                      [class.has-error]="form.controls.email.touched && form.controls.email.invalid">
                      <input
                        id="email"
                        type="text"
                        class="floating-input"
                        formControlName="email"
                        placeholder=" "
                        autocomplete="username webauthn"
                        [attr.aria-invalid]="form.controls.email.touched && form.controls.email.invalid"
                        [attr.aria-describedby]="form.controls.email.touched && form.controls.email.invalid ? 'email-error' : null" />
                      <label for="email" class="floating-label">Correo electrónico o usuario</label>
                    </div>

                    @if (form.controls.email.touched && form.controls.email.invalid) {
                      <p id="email-error" class="field-error" role="alert">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 8v4m0 4h.01" />
                        </svg>
                        <span>Ingresa tu correo electrónico o nombre de usuario.</span>
                      </p>
                    }
                  </div>

                  <div class="field-group">
                    <div
                      class="floating-field"
                      [class.has-error]="form.controls.password.touched && form.controls.password.invalid">
                      <input
                        id="password"
                        [type]="showPassword() ? 'text' : 'password'"
                        class="floating-input has-trailing-action"
                        formControlName="password"
                        placeholder=" "
                        autocomplete="current-password"
                        [attr.aria-invalid]="form.controls.password.touched && form.controls.password.invalid"
                        [attr.aria-describedby]="form.controls.password.touched && form.controls.password.invalid ? 'password-error' : null" />
                      <label for="password" class="floating-label">Contraseña</label>
                      <button
                        type="button"
                        class="floating-eye-btn"
                        (click)="toggleShowPassword()"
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
                      <p id="password-error" class="field-error" role="alert">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 8v4m0 4h.01" />
                        </svg>
                        <span>Ingresa tu contraseña para continuar.</span>
                      </p>
                    }
                  </div>

                  <div class="auth-meta-row">
                    <a
                      routerLink="/auth/forgot-password"
                      [queryParams]="forgotPasswordQueryParams()"
                      class="inline-link-btn">
                      ¿Olvidaste tu contraseña?
                    </a>
                  </div>
                </div>

                <div class="auth-actions">
                  @if (passkeySupported) {
                    <button
                      type="button"
                      class="btn-text"
                      [disabled]="isBusy()"
                      (click)="loginWithPasskey()">
                      @if (passkeySubmitting()) {
                        <app-loader mode="inline" size="xs" tone="inherit" label="Verificando..." />
                      } @else {
                        Usar biometría
                      }
                    </button>
                  } @else {
                    <a routerLink="/" class="btn-text">Volver al inicio</a>
                  }

                  <button type="submit" class="btn btn-primary auth-primary-btn" [disabled]="isBusy()">
                    @if (submitting()) {
                      <app-loader mode="inline" size="xs" tone="inherit" label="Ingresando..." />
                    } @else {
                      Iniciar sesión
                    }
                  </button>
                </div>
              </form>
            </section>
          </div>
        </main>

        <footer class="auth-footer">
          <a routerLink="/" class="auth-back-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M19 12H5m6 6-6-6 6-6" />
            </svg>
            <span>Volver al inicio</span>
          </a>

          <div class="footer-right">
            <nav class="footer-links" aria-label="Enlaces institucionales">
              <a routerLink="/">Inicio</a>
              <a routerLink="/sermones">Sermones</a>
              <a routerLink="/envivo">En vivo</a>
              <a routerLink="/visitanos">Visítanos</a>
            </nav>

            <button
              type="button"
              class="footer-theme-btn"
              (click)="themeService.toggle()"
              [attr.aria-label]="themeService.theme() === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'"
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
        </footer>
      </div>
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

  protected readonly isBusy = computed(() => this.submitting() || this.passkeySubmitting());
  protected readonly logoUrl = computed(() =>
    this.themeService.theme() === 'dark' ? '/images/brand/logo-blanco.webp' : '/images/brand/logo.webp'
  );

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  protected forgotPasswordQueryParams(): Record<string, string> | null {
    const value = this.form.controls.email.value.trim();
    return value.includes('@') ? { email: value } : null;
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.abortConditionalUi());
    void this.startConditionalPasskeyUi();
  }

  protected toggleShowPassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected submit(): void {
    if (this.isBusy()) {
      return;
    }

    const emailControl = this.form.controls.email;
    const trimmedEmail = emailControl.value.trim();
    if (trimmedEmail !== emailControl.value) {
      emailControl.setValue(trimmedEmail);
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
    if (this.isBusy()) {
      return;
    }

    this.abortConditionalUi();
    this.passkeySubmitting.set(true);
    this.errorMessage.set(null);

    try {
      const identifier = this.form.controls.email.value.trim();
      const email = identifier.includes('@') ? identifier : undefined;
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
