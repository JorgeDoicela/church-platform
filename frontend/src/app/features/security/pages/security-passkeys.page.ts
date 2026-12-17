import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PasskeySummary } from '../../../core/auth/passkey.models';
import { WebAuthnService } from '../../../core/auth/webauthn.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';

@Component({
  selector: 'app-security-passkeys-page',
  standalone: true,
  imports: [DatePipe, FormsModule, PageHeaderComponent, ErrorBannerComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Seguridad y llaves de acceso"
      subtitle="Administra tu biometría (huella, Face ID, Windows Hello) y llaves de seguridad FIDO2 para iniciar sesión sin contraseña." />

    <app-error-banner [message]="errorMessage()" />

    @if (statusMessage()) {
      <div class="status-banner" role="status">{{ statusMessage() }}</div>
    }

    <div class="stack-lg">
      <section class="card stack" aria-labelledby="register-passkey-heading">
        <div>
          <h2 id="register-passkey-heading" class="panel-title">Registrar este dispositivo</h2>
          <p class="panel-description">
            Crea una llave de acceso protegida por el chip de seguridad de tu equipo. No guarda tu huella en el servidor;
            solo almacena una clave pública criptográfica FIDO2.
          </p>
        </div>

        @if (!isSupported) {
          <div class="alert-info" role="status">
            Este navegador no soporta WebAuthn / Passkeys. Usa una versión reciente de Chrome, Edge, Safari o Firefox.
          </div>
        } @else {
          <form class="register-row" (ngSubmit)="registerCurrentDevice()">
            <div class="field register-field">
              <label for="deviceName">Nombre del dispositivo</label>
              <input
                id="deviceName"
                name="deviceName"
                type="text"
                maxlength="120"
                [(ngModel)]="deviceName"
                placeholder="Ej. Windows Hello · Laptop personal" />
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="registering()">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
                <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
                <path d="M2 12a10 10 0 0 1 18-6" />
                <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
                <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
              </svg>
              <span>{{ registering() ? 'Esperando verificación...' : 'Registrar huella / Passkey' }}</span>
            </button>
          </form>
        }
      </section>

      <section class="card stack" aria-labelledby="passkeys-list-heading">
        <div class="list-header">
          <div>
            <h2 id="passkeys-list-heading" class="panel-title">Dispositivos registrados</h2>
            <p class="panel-description">Puedes revocar cualquier llave en el momento que cambies o pierdas un equipo.</p>
          </div>
          <span class="badge badge-neutral">{{ passkeys().length }} registradas</span>
        </div>

        @if (loading()) {
          <p class="text-muted" role="status">Cargando llaves registradas...</p>
        } @else if (passkeys().length === 0) {
          <app-empty-state
            title="Aún no tienes llaves biométricas registradas"
            description="Registra este dispositivo arriba para iniciar sesión con tu huella, rostro o PIN del sistema." />
        } @else {
          <div class="stack-sm">
            @for (item of passkeys(); track item.id) {
              <div class="list-row passkey-row">
                <div class="passkey-info">
                  @if (editingId() === item.id) {
                    <form class="rename-form" (ngSubmit)="saveRename(item.id)">
                      <label class="sr-only" [attr.for]="'rename-' + item.id">Nuevo nombre del dispositivo</label>
                      <input
                        [id]="'rename-' + item.id"
                        class="input rename-input"
                        name="editingName"
                        type="text"
                        maxlength="120"
                        [(ngModel)]="editingName" />
                      <button type="submit" class="btn btn-primary btn-sm" [disabled]="busyId() === item.id">
                        Guardar
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="cancelRename()">
                        Cancelar
                      </button>
                    </form>
                  } @else {
                    <div class="passkey-title-line">
                      <strong class="passkey-name">{{ item.deviceName }}</strong>
                      @if (item.isBackedUp) {
                        <span class="badge badge-info">Sincronizada</span>
                      } @else {
                        <span class="badge badge-neutral">Este dispositivo</span>
                      }
                    </div>
                    <p class="text-muted passkey-meta">
                      Registrada: {{ item.createdAtUtc | date:'medium' }}
                      @if (item.lastUsedAtUtc) {
                        · Último acceso: {{ item.lastUsedAtUtc | date:'medium' }}
                      } @else {
                        · Aún sin usar
                      }
                    </p>
                  }
                </div>

                @if (editingId() !== item.id) {
                  <div class="passkey-actions">
                    @if (confirmDeleteId() === item.id) {
                      <span class="confirm-text">¿Revocar llave?</span>
                      <button
                        type="button"
                        class="btn btn-danger-soft btn-sm"
                        [disabled]="busyId() === item.id"
                        (click)="confirmDelete(item.id)">
                        {{ busyId() === item.id ? 'Revocando...' : 'Sí, revocar' }}
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="confirmDeleteId.set(null)">
                        Cancelar
                      </button>
                    } @else {
                      <button type="button" class="btn btn-secondary btn-sm" (click)="startRename(item)">
                        Renombrar
                      </button>
                      <button
                        type="button"
                        class="btn btn-danger-soft btn-sm"
                        (click)="confirmDeleteId.set(item.id)">
                        Revocar
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .status-banner {
      background-color: var(--status-success-bg);
      color: var(--status-success-text);
      border: 1px solid var(--status-success-text);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-4);
      font-size: 0.875rem;
      margin-bottom: var(--space-4);
    }

    .alert-info {
      background-color: var(--status-info-bg);
      color: var(--status-info-text);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-4);
      font-size: 0.875rem;
    }

    .register-row {
      display: flex;
      align-items: flex-end;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .register-field {
      flex: 1;
      min-width: 240px;
    }

    .btn-icon {
      width: 17px;
      height: 17px;
      flex-shrink: 0;
    }

    .list-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .passkey-row {
      flex-wrap: wrap;
    }

    .passkey-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      flex: 1;
      min-width: 220px;
    }

    .passkey-title-line {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .passkey-name {
      font-family: var(--font-heading);
      font-size: 0.95rem;
      color: var(--text-primary);
    }

    .passkey-meta {
      font-size: 0.8rem;
    }

    .passkey-actions,
    .rename-form {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .rename-input {
      min-width: 220px;
    }

    .confirm-text {
      font-size: 0.8rem;
      color: var(--status-danger-text);
      font-weight: 600;
    }

    .btn-danger-soft {
      background-color: var(--status-danger-bg);
      color: var(--status-danger-text);
      border-color: transparent;
    }

    .btn-danger-soft:hover:not(:disabled) {
      border-color: var(--status-danger-text);
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
    }
  `]
})
export class SecurityPasskeysPageComponent implements OnInit {
  private readonly webAuthnService = inject(WebAuthnService);

  protected readonly isSupported = this.webAuthnService.isSupported();
  protected readonly passkeys = signal<PasskeySummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly registering = signal(false);
  protected readonly busyId = signal<string | null>(null);
  protected readonly editingId = signal<string | null>(null);
  protected readonly confirmDeleteId = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly statusMessage = signal<string | null>(null);

  protected deviceName = this.webAuthnService.suggestDeviceName();
  protected editingName = '';

  ngOnInit(): void {
    this.loadPasskeys();
  }

  protected async registerCurrentDevice(): Promise<void> {
    if (this.registering()) {
      return;
    }

    this.registering.set(true);
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    try {
      const created = await this.webAuthnService.registerPasskey(this.deviceName);
      this.passkeys.update((items) => [created, ...items]);
      this.statusMessage.set(`Llave "${created.deviceName}" registrada correctamente.`);
      this.deviceName = this.webAuthnService.suggestDeviceName();
    } catch (error) {
      this.errorMessage.set(
        this.webAuthnService.extractErrorMessage(error, 'No se pudo registrar la llave de acceso.')
      );
    } finally {
      this.registering.set(false);
    }
  }

  protected startRename(item: PasskeySummary): void {
    this.confirmDeleteId.set(null);
    this.editingId.set(item.id);
    this.editingName = item.deviceName;
  }

  protected cancelRename(): void {
    this.editingId.set(null);
    this.editingName = '';
  }

  protected saveRename(passkeyId: string): void {
    const trimmed = this.editingName.trim();
    if (!trimmed) {
      this.errorMessage.set('El nombre del dispositivo no puede estar vacío.');
      return;
    }

    this.busyId.set(passkeyId);
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    this.webAuthnService.renamePasskey(passkeyId, trimmed).subscribe({
      next: (updated) => {
        this.passkeys.update((items) => items.map((item) => (item.id === updated.id ? updated : item)));
        this.editingId.set(null);
        this.busyId.set(null);
        this.statusMessage.set('Nombre de dispositivo actualizado.');
      },
      error: (error) => {
        this.busyId.set(null);
        this.errorMessage.set(
          this.webAuthnService.extractErrorMessage(error, 'No se pudo actualizar el nombre del dispositivo.')
        );
      }
    });
  }

  protected confirmDelete(passkeyId: string): void {
    this.busyId.set(passkeyId);
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    this.webAuthnService.deletePasskey(passkeyId).subscribe({
      next: () => {
        this.passkeys.update((items) => items.filter((item) => item.id !== passkeyId));
        this.confirmDeleteId.set(null);
        this.busyId.set(null);
        this.statusMessage.set('Llave de acceso revocada.');
      },
      error: (error) => {
        this.busyId.set(null);
        this.errorMessage.set(
          this.webAuthnService.extractErrorMessage(error, 'No se pudo revocar la llave de acceso.')
        );
      }
    });
  }

  private loadPasskeys(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.webAuthnService.listPasskeys().subscribe({
      next: (items) => {
        this.passkeys.set(items);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(
          this.webAuthnService.extractErrorMessage(error, 'No se pudieron cargar tus llaves de acceso.')
        );
      }
    });
  }
}
