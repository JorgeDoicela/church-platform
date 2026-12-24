import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { PasskeyEnrollmentPromptComponent } from '../auth/passkey-enrollment-prompt.component';
import { WebAuthnService } from '../auth/webauthn.service';
import { PermissionService } from '../rbac/permission.service';
import { PERMISSIONS } from '../rbac/permissions.constants';
import { ThemeService } from '../services/theme.service';
import { ScrollAreaComponent } from '../../shared/components/scroll-area.component';

const PASSKEY_PROMPT_DISMISSED_PREFIX = 'cp_passkey_prompt_dismissed_';

interface NavItem {
  label: string;
  route: string;
  requiredPermissions: readonly string[];
}

@Component({
  selector: 'app-main-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ScrollAreaComponent, PasskeyEnrollmentPromptComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <aside class="sidebar" aria-label="Navegación principal">
        <a class="brand" routerLink="/" aria-label="Ir a la página principal">
          <span class="brand-logo-badge">
            <img
              class="brand-logo"
              src="/images/brand/logo.webp"
              alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
              width="36"
              height="42"
              decoding="async" />
          </span>
          <span class="brand-copy">
            <span class="brand-title">IBSS</span>
            <span class="brand-subtitle">Iglesia Bautista Soberano Señor</span>
          </span>
        </a>

        <app-scroll-area class="nav-scroll" tone="dark" size="compact">
          <nav class="nav-list">
            @for (item of visibleNavItems(); track item.route) {
              <a
                class="nav-link"
                [routerLink]="item.route"
                routerLinkActive="active">
                {{ item.label }}
              </a>
            }
          </nav>
        </app-scroll-area>

        <div class="sidebar-footer">
          <div class="user-summary">
            <span class="user-name">{{ user()?.fullName ?? 'Invitado' }}</span>
            <span class="user-email">{{ user()?.email ?? '' }}</span>
          </div>
          <div class="footer-actions">
            <button type="button" class="btn btn-outline-light btn-sm footer-btn" (click)="themeService.toggle()">
              {{ themeService.theme() === 'light' ? 'Modo oscuro' : 'Modo claro' }}
            </button>
            <button type="button" class="btn btn-outline-light btn-sm footer-btn" (click)="authService.logout()">
              Cerrar sesión
            </button>
          </div>
        </div>
      </aside>

      <main class="content">
        <router-outlet />
      </main>
    </div>

    @if (showPasskeyPrompt()) {
      <app-passkey-enrollment-prompt
        [registering]="passkeyRegistering()"
        [completed]="passkeyCompleted()"
        [errorMessage]="passkeyError()"
        (configure)="onConfigurePasskey($event)"
        (remindLater)="closePasskeyPrompt()"
        (dismissForever)="dismissPasskeyPromptForever()"
        (finished)="closePasskeyPrompt()" />
    }
  `,
  styles: [`
    .shell {
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      min-height: 100dvh;
      align-items: start;
    }

    .sidebar {
      position: sticky;
      top: 0;
      height: 100dvh;
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      display: flex;
      flex-direction: column;
      padding: var(--space-5);
      gap: var(--space-5);
      overflow: hidden;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding-bottom: var(--space-4);
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      color: var(--text-on-dark);
      text-decoration: none;
    }

    .brand-logo-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background-color: var(--brand-white);
      border-radius: var(--radius-md);
      padding: var(--space-1);
      flex-shrink: 0;
    }

    .brand-logo {
      height: 40px;
      width: auto;
      object-fit: contain;
      display: block;
    }

    .brand-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .brand-title {
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    .brand-subtitle {
      font-size: 0.75rem;
      color: var(--text-muted-on-dark);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .nav-scroll {
      flex: 1;
      min-height: 0;
    }

    .nav-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .nav-link {
      color: var(--text-muted-on-dark);
      text-decoration: none;
      padding: var(--space-2) var(--space-4);
      border-radius: var(--radius-pill);
      font-size: 0.9rem;
      font-weight: 500;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .nav-link:hover,
    .nav-link.active {
      background-color: rgba(115, 198, 240, 0.14);
      color: var(--brand-sky);
    }

    .sidebar-footer {
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      padding-top: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex-shrink: 0;
    }

    .user-summary {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .user-name {
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-email {
      font-size: 0.75rem;
      color: var(--text-muted-on-dark);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .footer-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .footer-btn {
      flex: 1;
      white-space: nowrap;
    }

    .content {
      padding: var(--space-6);
      width: 100%;
      min-width: 0;
    }

    @media (max-width: 900px) {
      .shell {
        grid-template-columns: 1fr;
      }

      .sidebar {
        position: static;
        height: auto;
        overflow: visible;
        padding: var(--space-4);
        gap: var(--space-4);
      }

      .content {
        padding: var(--space-4);
      }
    }
  `]
})
export class MainShellComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  protected readonly authService = inject(AuthService);
  private readonly webAuthnService = inject(WebAuthnService);
  protected readonly themeService = inject(ThemeService);
  private readonly permissionService = inject(PermissionService);

  protected readonly user = this.authService.user;
  protected readonly showPasskeyPrompt = signal(false);
  protected readonly passkeyRegistering = signal(false);
  protected readonly passkeyCompleted = signal(false);
  protected readonly passkeyError = signal<string | null>(null);

  private readonly navItems: readonly NavItem[] = [
    {
      label: 'Comunicaciones',
      route: '/communications',
      requiredPermissions: [
        PERMISSIONS.communications.projectsRead,
        PERMISSIONS.communications.assetsRead,
        PERMISSIONS.communications.tasksRead
      ]
    },
    {
      label: 'Transmisiones en Vivo',
      route: '/broadcasting',
      requiredPermissions: [
        PERMISSIONS.broadcasting.livesRead,
        PERMISSIONS.broadcasting.livesManage,
        PERMISSIONS.broadcasting.analyticsRead
      ]
    },
    {
      label: 'Sermones',
      route: '/sermons',
      requiredPermissions: [
        PERMISSIONS.sermons.catalogRead,
        PERMISSIONS.sermons.catalogManage
      ]
    },
    {
      label: 'Horarios',
      route: '/schedules',
      requiredPermissions: [
        PERMISSIONS.schedules.catalogRead,
        PERMISSIONS.schedules.catalogManage
      ]
    },
    {
      label: 'Seguridad y acceso',
      route: '/security',
      requiredPermissions: []
    }
  ];

  protected readonly visibleNavItems = computed(() =>
    this.navItems.filter(
      (item) => item.requiredPermissions.length === 0 || this.permissionService.hasAnyPermission(item.requiredPermissions)
    )
  );

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!this.authService.consumePasswordLoginFlag() || !this.webAuthnService.isSupported()) {
      return;
    }

    if (this.router.url.startsWith('/security')) {
      return;
    }

    const userId = this.user()?.id;
    if (!userId || localStorage.getItem(`${PASSKEY_PROMPT_DISMISSED_PREFIX}${userId}`) === '1') {
      return;
    }

    this.webAuthnService.listPasskeys().subscribe({
      next: (passkeys) => {
        if (passkeys.length === 0) {
          this.showPasskeyPrompt.set(true);
        }
      },
      error: () => {
        // Silent ignore: passkey prompt is an optional post-login enhancement
      }
    });
  }

  protected async onConfigurePasskey(deviceName: string): Promise<void> {
    this.passkeyRegistering.set(true);
    this.passkeyError.set(null);

    try {
      await this.webAuthnService.registerPasskey(deviceName);
      this.passkeyRegistering.set(false);
      this.passkeyCompleted.set(true);
    } catch (error) {
      this.passkeyRegistering.set(false);
      this.passkeyError.set(
        this.webAuthnService.extractErrorMessage(error, 'No se pudo registrar la llave de acceso en este dispositivo.')
      );
    }
  }

  protected closePasskeyPrompt(): void {
    this.showPasskeyPrompt.set(false);
    this.passkeyCompleted.set(false);
    this.passkeyError.set(null);
  }

  protected dismissPasskeyPromptForever(): void {
    const userId = this.user()?.id;
    if (userId && isPlatformBrowser(this.platformId)) {
      localStorage.setItem(`${PASSKEY_PROMPT_DISMISSED_PREFIX}${userId}`, '1');
    }
    this.closePasskeyPrompt();
  }
}
