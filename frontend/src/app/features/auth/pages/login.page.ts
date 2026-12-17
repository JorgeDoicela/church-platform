import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { WebAuthnService } from '../../../core/auth/webauthn.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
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
          <a routerLink="/" class="back-link-glass">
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
        <a routerLink="/" class="back-link-mobile">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
            <path d="M19 12H5m6 6-6-6 6-6" />
          </svg>
          <span>Volver al inicio</span>
        </a>

        <section class="auth-form-shell" aria-labelledby="login-heading">
          <div class="auth-header">
            <img
              class="auth-logo"
              src="/images/brand/logo.webp"
              alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
              width="62"
              height="74"
              decoding="async" />
            <h1 id="login-heading" class="auth-title">Iniciar sesión</h1>
            <p class="auth-subtitle">Accede a tus ministerios asignados en IBSS.</p>
          </div>

          <app-error-banner [message]="errorMessage()" />

          <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
            <div class="field">
              <label for="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                formControlName="email"
                autocomplete="email webauthn"
                placeholder="iglesia@laibss.com" />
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

            <button
              type="submit"
              class="btn btn-primary auth-submit"
              [disabled]="form.invalid || submitting() || passkeySubmitting()">
              {{ submitting() ? 'Ingresando...' : 'Iniciar sesión' }}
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
              <span>{{ passkeySubmitting() ? 'Verificando biometría...' : 'Ingresar con huella o llave de acceso' }}</span>
            </button>
          }
        </section>
      </main>
    </div>
  `,
  styles: [`
    .auth-split {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(420px, 0.85fr);
      min-height: 100vh;
      background-color: var(--surface-card);
    }

    .auth-visual {
      position: relative;
      overflow: hidden;
      background-color: var(--surface-sidebar);
      color: var(--brand-white);
      display: flex;
    }

    .visual-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 40%;
    }

    .visual-scrim {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(
          to top,
          rgba(var(--scrim-rgb), 0.92) 0%,
          rgba(var(--scrim-rgb), 0.56) 44%,
          rgba(var(--scrim-rgb), 0.24) 100%
        ),
        linear-gradient(
          to right,
          rgba(var(--scrim-rgb), 0.45) 0%,
          transparent 65%
        );
    }

    .visual-inner {
      position: relative;
      z-index: 1;
      width: 100%;
      padding: clamp(2rem, 4vw, 3.25rem);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
    }

    .back-link-glass,
    .back-link-mobile {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: 0.5rem 1.05rem;
      border-radius: var(--radius-pill);
      font-family: var(--font-heading);
      font-size: 0.8rem;
      font-weight: 600;
      text-decoration: none;
      transition: background-color var(--transition-fast), border-color var(--transition-fast);
    }

    .back-link-glass {
      color: var(--brand-white);
      background-color: rgba(255, 255, 255, 0.10);
      border: 1px solid rgba(255, 255, 255, 0.24);
      backdrop-filter: blur(10px);
    }

    .back-link-glass:hover {
      background-color: rgba(255, 255, 255, 0.18);
      border-color: rgba(255, 255, 255, 0.40);
      color: var(--brand-white);
    }

    .back-link-glass svg,
    .back-link-mobile svg {
      width: 16px;
      height: 16px;
    }

    .visual-copy {
      max-width: 520px;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .visual-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--brand-gold);
    }

    .visual-heading {
      display: flex;
      flex-direction: column;
      gap: 0.12rem;
      font-size: clamp(2rem, 3.2vw, 2.85rem);
      font-weight: 700;
      line-height: 1.08;
      color: var(--brand-white);
      letter-spacing: -0.025em;
      text-shadow: 0 2px 20px rgba(0, 0, 0, 0.35);
    }

    .visual-accent {
      font-style: italic;
      font-weight: 500;
      color: var(--brand-gold);
    }

    .visual-text {
      font-size: 0.95rem;
      line-height: 1.65;
      color: rgba(255, 255, 255, 0.84);
      max-width: 44ch;
    }

    .auth-panel {
      position: relative;
      display: grid;
      place-items: center;
      padding: clamp(2rem, 5vw, 3.5rem) clamp(1.5rem, 4vw, 3rem);
      background-color: var(--surface-card);
      border-left: 1px solid var(--border-subtle);
    }

    .back-link-mobile {
      display: none;
      position: absolute;
      top: var(--space-5);
      left: var(--space-5);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      color: var(--text-primary);
    }

    .back-link-mobile:hover {
      background-color: var(--surface-elevated);
      border-color: var(--border-strong);
    }

    .auth-form-shell {
      width: 100%;
      max-width: 380px;
    }

    .auth-header {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      margin-bottom: var(--space-6);
    }

    .auth-logo {
      height: 68px;
      width: auto;
      object-fit: contain;
      margin-bottom: var(--space-4);
    }

    .auth-title {
      margin: 0;
      font-size: 1.65rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .auth-subtitle {
      margin: var(--space-1) 0 0;
      color: var(--text-secondary);
      font-size: 0.92rem;
    }

    .auth-submit {
      width: 100%;
      padding: 0.7rem 1.4rem;
      margin-top: var(--space-1);
    }

    .passkey-btn {
      width: 100%;
      padding: 0.68rem 1.4rem;
    }

    .passkey-icon {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }

    .auth-divider {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      margin: var(--space-5) 0;
      color: var(--text-secondary);
      font-size: 0.78rem;
    }

    .auth-divider::before,
    .auth-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background-color: var(--border-subtle);
    }

    @media (max-width: 960px) {
      .auth-split {
        grid-template-columns: 1fr;
        background-color: var(--surface-canvas);
      }

      .auth-visual {
        display: none;
      }

      .auth-panel {
        border-left: 0;
        background-color: var(--surface-canvas);
        padding-top: calc(var(--space-8) * 2.2);
      }

      .back-link-mobile {
        display: inline-flex;
      }

      .auth-form-shell {
        background-color: var(--surface-card);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-xl);
        box-shadow: var(--shadow-sm);
        padding: var(--space-6);
        max-width: 420px;
      }
    }
  `]
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly webAuthnService = inject(WebAuthnService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private conditionalAbortController: AbortController | null = null;

  protected readonly passkeySupported = this.webAuthnService.isSupported();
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
    if (this.form.invalid || this.submitting() || this.passkeySubmitting()) {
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
