import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { ThemeService } from '../../../core/services/theme.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('newPassword')?.value as string | undefined;
  const confirm = group.get('confirmPassword')?.value as string | undefined;
  if (!password || !confirm) {
    return null;
  }
  return password === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-reset-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorBannerComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './login.page.scss',
  template: `
    <div class="auth-page">
      <div class="auth-container">
        <main class="auth-card" [class.is-busy]="submitting()" aria-labelledby="reset-heading">
          @if (submitting()) {
            <div class="auth-progress" role="progressbar" aria-label="Actualizando contraseña">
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

              <h1 id="reset-heading" class="auth-title">Nueva contraseña</h1>
              <p class="auth-subtitle">
                Elige una nueva contraseña de al menos 6 caracteres para tu cuenta de IBSS.
              </p>
            </section>

            <section class="auth-form-col">
              <app-error-banner [message]="errorMessage()" />

              @if (!hasToken()) {
                <div class="auth-form">
                  <div class="auth-status-panel" role="alert">
                    <div class="auth-status-header">
                      <svg class="auth-status-icon is-danger" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 8v4m0 4h.01" />
                      </svg>
                      <h2 class="auth-status-title">Enlace de recuperación inválido</h2>
                    </div>

                    <p class="auth-status-text">
                      El enlace está incompleto o ha expirado. Solicita un nuevo correo de recuperación para restablecer tu contraseña.
                    </p>
                  </div>

                  <div class="auth-actions">
                    <a routerLink="/auth/login" class="btn-text">Volver al inicio de sesión</a>
                    <a routerLink="/auth/forgot-password" class="btn btn-primary auth-primary-btn">
                      Solicitar nuevo enlace
                    </a>
                  </div>
                </div>
              } @else if (completedMessage(); as doneMessage) {
                <div class="auth-form">
                  <div class="auth-status-panel" role="status">
                    <div class="auth-status-header">
                      <svg class="auth-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <h2 class="auth-status-title">Contraseña actualizada</h2>
                    </div>

                    <p class="auth-status-text">{{ doneMessage }}</p>
                  </div>

                  <div class="auth-actions">
                    <a routerLink="/auth/login" class="btn btn-primary auth-primary-btn">
                      Iniciar sesión
                    </a>
                  </div>
                </div>
              } @else {
                <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form" novalidate>
                  <div class="auth-fields">
                    <div class="field-group">
                      <div
                        class="floating-field"
                        [class.has-error]="form.controls.newPassword.touched && form.controls.newPassword.invalid">
                        <input
                          id="new-password"
                          [type]="showPasswords() ? 'text' : 'password'"
                          class="floating-input has-trailing-action"
                          formControlName="newPassword"
                          placeholder=" "
                          autocomplete="new-password"
                          [attr.aria-invalid]="form.controls.newPassword.touched && form.controls.newPassword.invalid"
                          [attr.aria-describedby]="form.controls.newPassword.touched && form.controls.newPassword.invalid ? 'new-password-error' : null" />
                        <label for="new-password" class="floating-label">Nueva contraseña</label>
                        <button
                          type="button"
                          class="floating-eye-btn"
                          (click)="toggleShowPasswords()"
                          [attr.aria-label]="showPasswords() ? 'Ocultar contraseñas' : 'Mostrar contraseñas'"
                          [attr.aria-pressed]="showPasswords()">
                          @if (showPasswords()) {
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

                      @if (form.controls.newPassword.touched && form.controls.newPassword.invalid) {
                        <p id="new-password-error" class="field-error" role="alert">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8v4m0 4h.01" />
                          </svg>
                          <span>La contraseña debe tener al menos 6 caracteres.</span>
                        </p>
                      }
                    </div>

                    <div class="field-group">
                      <div
                        class="floating-field"
                        [class.has-error]="showMismatchError()">
                        <input
                          id="confirm-password"
                          [type]="showPasswords() ? 'text' : 'password'"
                          class="floating-input has-trailing-action"
                          formControlName="confirmPassword"
                          placeholder=" "
                          autocomplete="new-password"
                          [attr.aria-invalid]="showMismatchError()"
                          [attr.aria-describedby]="showMismatchError() ? 'confirm-password-error' : null" />
                        <label for="confirm-password" class="floating-label">Confirmar contraseña</label>
                        <button
                          type="button"
                          class="floating-eye-btn"
                          (click)="toggleShowPasswords()"
                          [attr.aria-label]="showPasswords() ? 'Ocultar contraseñas' : 'Mostrar contraseñas'"
                          [attr.aria-pressed]="showPasswords()">
                          @if (showPasswords()) {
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

                      @if (showMismatchError()) {
                        <p id="confirm-password-error" class="field-error" role="alert">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8v4m0 4h.01" />
                          </svg>
                          <span>Las contraseñas no coinciden.</span>
                        </p>
                      }
                    </div>
                  </div>

                  <div class="auth-actions">
                    <a routerLink="/auth/login" class="btn-text">Cancelar</a>

                    <button type="submit" class="btn btn-primary auth-primary-btn" [disabled]="submitting()">
                      @if (submitting()) {
                        <app-loader mode="inline" size="xs" tone="inherit" label="Guardando..." />
                      } @else {
                        Guardar contraseña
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
export class ResetPasswordPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  protected readonly themeService = inject(ThemeService);

  protected readonly token = signal<string>('');
  protected readonly showPasswords = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly completedMessage = signal<string | null>(null);

  protected readonly hasToken = computed(() => this.token().length > 0);

  protected readonly logoUrl = computed(() =>
    this.themeService.theme() === 'dark' ? '/images/brand/logo-blanco.webp' : '/images/brand/logo.webp'
  );

  protected readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordsMatchValidator }
  );

  ngOnInit(): void {
    const queryToken = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';
    this.token.set(queryToken);
  }

  protected showMismatchError(): boolean {
    return (
      this.form.controls.confirmPassword.touched &&
      (this.form.hasError('passwordMismatch') || this.form.controls.confirmPassword.invalid)
    );
  }

  protected toggleShowPasswords(): void {
    this.showPasswords.update((visible) => !visible);
  }

  protected submit(): void {
    if (this.submitting() || !this.hasToken()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authService
      .resetPassword({
        token: this.token(),
        newPassword: this.form.controls.newPassword.value
      })
      .subscribe({
        next: (response) => {
          this.submitting.set(false);
          this.completedMessage.set(response.message);
        },
        error: (err: ProblemDetailsError) => {
          this.submitting.set(false);
          this.errorMessage.set(
            err.detail || 'No se pudo actualizar la contraseña. Solicita un nuevo enlace de recuperación.'
          );
        }
      });
  }
}
