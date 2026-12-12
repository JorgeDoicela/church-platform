import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, ErrorBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-wrapper">
      <section class="card auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading" class="auth-title">Church Platform</h1>
        <p class="auth-subtitle">Sign in to access your assigned ministries.</p>

        <app-error-banner [message]="errorMessage()" />

        <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
          <div class="field">
            <label for="email">Email</label>
            <input id="email" type="email" formControlName="email" autocomplete="email" placeholder="user@church.org" />
          </div>

          <div class="field">
            <label for="password">Password</label>
            <input id="password" type="password" formControlName="password" autocomplete="current-password" />
          </div>

          <button type="submit" class="btn btn-primary" [disabled]="form.invalid || submitting()">
            {{ submitting() ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: var(--space-4);
    }

    .auth-card {
      width: 100%;
      max-width: 420px;
    }

    .auth-title {
      margin: 0;
      font-size: 1.4rem;
      font-weight: 700;
    }

    .auth-subtitle {
      margin: var(--space-1) 0 var(--space-5);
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
    password: ['', [Validators.required, Validators.minLength(8)]]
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
        this.errorMessage.set(err.detail || 'Authentication failed.');
      }
    });
  }
}
