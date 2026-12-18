import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoaderComponent } from '../../shared/components/loader/loader.component';

@Component({
  selector: 'app-passkey-enrollment-prompt',
  standalone: true,
  imports: [ErrorBannerComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()'
  },
  styles: [`
    .prompt-backdrop {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: rgba(var(--scrim-rgb), 0.56);
      backdrop-filter: blur(4px);
      display: grid;
      place-items: center;
      padding: var(--space-4);
    }

    .prompt-card {
      width: 100%;
      max-width: 480px;
      max-height: 90vh;
      overflow-y: auto;
      background: var(--surface-card);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .prompt-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .prompt-icon-badge {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-pill);
      background: var(--brand-navy);
      color: var(--brand-white);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    :host-context([data-theme='dark']) .prompt-icon-badge {
      background: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .prompt-icon-badge svg {
      width: 24px;
      height: 24px;
    }

    .prompt-title-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .prompt-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .prompt-title {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.25;
    }

    .prompt-description {
      margin: 0;
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    .prompt-success {
      background: var(--status-success-bg);
      color: var(--status-success-text);
      border: 1px solid color-mix(in srgb, var(--status-success-text) 35%, transparent);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-4);
      font-size: 0.875rem;
      font-weight: 500;
    }

    .prompt-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      justify-content: flex-end;
      padding-top: var(--space-2);
    }

    .prompt-dismiss-link {
      align-self: flex-start;
      background: transparent;
      border: 0;
      padding: var(--space-1) 0;
      font-size: 0.8rem;
      color: var(--text-secondary);
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .prompt-dismiss-link:hover {
      color: var(--text-primary);
    }

    @media (max-width: 480px) {
      .prompt-card {
        padding: var(--space-5);
      }

      .prompt-actions {
        flex-direction: column-reverse;
      }

      .prompt-actions .btn {
        width: 100%;
      }
    }
  `],
  template: `
    <div
      class="prompt-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passkey-prompt-title"
      (click)="onBackdropClick($event)">
      <section class="prompt-card">
        <div class="prompt-header">
          <div class="prompt-icon-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
              <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
              <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
              <path d="M2 12a10 10 0 0 1 18-6" />
              <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
              <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
            </svg>
          </div>
          <button
            type="button"
            class="icon-btn"
            aria-label="Cerrar sugerencia"
            [disabled]="registering()"
            (click)="remindLater.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="prompt-title-group">
          <span class="prompt-eyebrow">Acceso rápido y seguro</span>
          <h2 id="passkey-prompt-title" class="prompt-title">¿Configurar clave de acceso en este dispositivo?</h2>
        </div>

        <p class="prompt-description">
          Activa el inicio de sesión con tu huella, rostro, PIN de Windows Hello o llave de seguridad FIDO2 para entrar
          sin escribir tu contraseña la próxima vez.
        </p>

        <app-error-banner [message]="errorMessage()" />

        @if (completed()) {
          <div class="prompt-success" role="status">
            Llave de acceso registrada correctamente. Ya puedes iniciar sesión con biometría desde este equipo.
          </div>

          <div class="prompt-actions">
            <button type="button" class="btn btn-primary" (click)="finished.emit()">
              Continuar
            </button>
          </div>
        } @else {
          <form class="form-stack" (submit)="onConfigure($event)">
            <div class="field">
              <label for="post-login-device-name">Nombre de este dispositivo (opcional)</label>
              <input
                id="post-login-device-name"
                name="deviceName"
                type="text"
                class="input"
                maxlength="120"
                [value]="deviceName()"
                (input)="onDeviceNameInput($event)"
                placeholder="Ej. Windows Hello · Laptop personal" />
            </div>

            <div class="prompt-actions">
              <button
                type="button"
                class="btn btn-secondary"
                [disabled]="registering()"
                (click)="remindLater.emit()">
                Ahora no
              </button>
              <button
                type="submit"
                class="btn btn-primary"
                [disabled]="registering()">
                @if (registering()) {
                  <app-loader mode="inline" size="xs" tone="inherit" label="Verificando..." />
                } @else {
                  Configurar ahora
                }
              </button>
            </div>
          </form>

          <button
            type="button"
            class="prompt-dismiss-link"
            [disabled]="registering()"
            (click)="dismissForever.emit()">
            No volver a mostrar en este navegador
          </button>
        }
      </section>
    </div>
  `
})
export class PasskeyEnrollmentPromptComponent {
  readonly registering = input(false);
  readonly completed = input(false);
  readonly errorMessage = input<string | null>(null);

  readonly configure = output<string>();
  readonly remindLater = output<void>();
  readonly dismissForever = output<void>();
  readonly finished = output<void>();

  protected readonly deviceName = signal('');

  protected onDeviceNameInput(event: Event): void {
    this.deviceName.set((event.target as HTMLInputElement).value);
  }

  protected onConfigure(event: Event): void {
    event.preventDefault();
    if (this.registering()) {
      return;
    }
    this.configure.emit(this.deviceName().trim());
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.registering()) {
      if (this.completed()) {
        this.finished.emit();
      } else {
        this.remindLater.emit();
      }
    }
  }

  protected onEscape(): void {
    if (this.registering()) {
      return;
    }
    if (this.completed()) {
      this.finished.emit();
    } else {
      this.remindLater.emit();
    }
  }
}
