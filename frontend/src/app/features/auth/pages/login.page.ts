import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-wrapper">
      <a routerLink="/" class="back-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
          <path d="M19 12H5m6 6-6-6 6-6" />
        </svg>
        <span>Volver al inicio</span>
      </a>

      <section class="card auth-card" aria-labelledby="login-heading">
          <div class="auth-header">
            <img
              class="auth-logo"
              src="/images/brand/logo.webp"
              alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
              width="68"
              height="80"
              decoding="async" />
            <h1 id="login-heading" class="auth-title">Iglesia Bautista Soberano Señor</h1>
            <p class="auth-subtitle">Inicia sesión para acceder a tus ministerios asignados.</p>
          </div>

          <app-error-banner [message]="errorMessage()" />

          <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
            <div class="field">
              <label for="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                formControlName="email"
                autocomplete="email"
                placeholder="usuario@iglesia.org" />
            </div>

            <div class="field">
              <label for="password">Contraseña</label>
              <input
                id="password"
                type="password"
                formControlName="password"
                autocomplete="current-password"
                placeholder="••••••••" />
            </div>

            <button type="submit" class="btn btn-primary" [disabled]="form.invalid || submitting()">
              {{ submitting() ? 'Ingresando...' : 'Iniciar sesión' }}
            </button>
          </form>
      </section>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      position: relative;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: calc(var(--space-8) * 1.75) var(--space-5) var(--space-6);
    }

    .back-link {
      position: absolute;
      top: var(--space-5);
      left: clamp(1.25rem, 3.5vw, 3.5rem);
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: 0.5rem 1rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      box-shadow: var(--shadow-sm);
      font-family: var(--font-heading);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-primary);
      text-decoration: none;
      transition: background-color var(--transition-fast), border-color var(--transition-fast);
    }

    .back-link:hover {
      background-color: var(--surface-elevated);
      border-color: var(--border-strong);
    }

    .back-link svg {
      width: 16px;
      height: 16px;
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      border-radius: var(--radius-xl);
      padding: var(--space-8);
    }

    .auth-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      margin-bottom: var(--space-5);
    }

    .auth-logo {
      height: 76px;
      width: auto;
      object-fit: contain;
      margin-bottom: var(--space-3);
    }

    .auth-title {
      margin: 0;
      font-size: 1.4rem;
      font-weight: 700;
    }

    .auth-subtitle {
      margin: var(--space-1) 0 0;
      color: var(--text-secondary);
      font-size: 0.9rem;
    }
  `]
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      return;
    }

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
}
