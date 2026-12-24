import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { ThemeService } from '../../../core/services/theme.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';

@Component({
  selector: 'app-forgot-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorBannerComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './login.page.scss',
  template: `
    <div class="auth-page">
      <div class="auth-container">
        <main class="auth-card" [class.is-busy]="submitting()" aria-labelledby="forgot-heading">
          @if (submitting()) {
            <div class="auth-progress" role="progressbar" aria-label="Enviando enlace de recuperación">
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

              <h1 id="forgot-heading" class="auth-title">Recuperar contraseña</h1>
              <p class="auth-subtitle">
                Ingresa el correo electrónico de tu cuenta de IBSS y te enviaremos un enlace para definir una nueva contraseña.
              </p>
            </section>

            <section class="auth-form-col">
              <app-error-banner [message]="errorMessage()" />

              @if (submittedMessage(); as successMsg) {
                <div class="auth-form">
                  <div class="auth-status-panel" role="status">
                    <div class="auth-status-header">
                      <svg class="auth-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <h2 class="auth-status-title">Revisa tu correo electrónico</h2>
                    </div>

                    <p class="auth-status-text">{{ successMsg }}</p>
                    <p class="auth-status-text">
                      Si no aparece en tu bandeja principal, verifica la carpeta de correo no deseado.
                    </p>
                  </div>

                  <div class="auth-actions">
                    <button
                      type="button"
                      class="btn-text"
                      [disabled]="submitting()"
                      (click)="resetView()">
                      Usar otro correo
                    </button>

                    <a routerLink="/auth/login" class="btn btn-primary auth-primary-btn">
                      Volver al inicio de sesión
                    </a>
                  </div>
                </div>
              } @else {
                <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form" novalidate>
                  <div class="auth-fields auth-fields-centered">
                    <div class="field-group">
                      <div
                        class="floating-field"
                        [class.has-error]="form.controls.email.touched && form.controls.email.invalid">
                        <input
                          id="forgot-email"
                          type="email"
                          class="floating-input"
                          formControlName="email"
                          placeholder=" "
                          autocomplete="email"
                          [attr.aria-invalid]="form.controls.email.touched && form.controls.email.invalid"
                          [attr.aria-describedby]="form.controls.email.touched && form.controls.email.invalid ? 'forgot-email-error' : null" />
                        <label for="forgot-email" class="floating-label">Correo electrónico</label>
                      </div>

                      @if (form.controls.email.touched && form.controls.email.invalid) {
                        <p id="forgot-email-error" class="field-error" role="alert">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8v4m0 4h.01" />
                          </svg>
                          <span>Ingresa un correo electrónico válido.</span>
                        </p>
                      }
                    </div>
                  </div>

                  <div class="auth-actions">
                    <a routerLink="/auth/login" class="btn-text">Volver al inicio de sesión</a>

                    <button type="submit" class="btn btn-primary auth-primary-btn" [disabled]="submitting()">
                      @if (submitting()) {
                        <app-loader mode="inline" size="xs" tone="inherit" label="Enviando..." />
                      } @else {
                        Enviar enlace
                      }
                    </button>
                  </div>
                </form>
              }
            </section>
          </div>
        </main>

        <footer class="auth-footer">
          <a routerLink="/auth/login" class="auth-back-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M19 12H5m6 6-6-6 6-6" />
            </svg>
            <span>Volver al inicio de sesión</span>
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
export class ForgotPasswordPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  protected readonly themeService = inject(ThemeService);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly submittedMessage = signal<string | null>(null);

  protected readonly logoUrl = computed(() =>
    this.themeService.theme() === 'dark' ? '/images/brand/logo-blanco.webp' : '/images/brand/logo.webp'
  );

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  ngOnInit(): void {
    const prefilledEmail = this.route.snapshot.queryParamMap.get('email')?.trim();
    if (prefilledEmail) {
      this.form.controls.email.setValue(prefilledEmail);
    }
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }

    const emailControl = this.form.controls.email;
    const trimmed = emailControl.value.trim();
    if (trimmed !== emailControl.value) {
      emailControl.setValue(trimmed);
    }

    if (emailControl.invalid) {
      emailControl.markAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authService.requestPasswordReset({ email: trimmed }).subscribe({
      next: (response) => {
        this.submitting.set(false);
        this.submittedMessage.set(response.message);
      },
      error: (err: ProblemDetailsError) => {
        this.submitting.set(false);
        this.errorMessage.set(
          err.detail || 'No se pudo procesar la solicitud de recuperación. Intenta nuevamente.'
        );
      }
    });
  }

  protected resetView(): void {
    this.submittedMessage.set(null);
    this.errorMessage.set(null);
  }
}
