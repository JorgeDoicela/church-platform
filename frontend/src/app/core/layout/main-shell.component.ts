import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { PermissionService } from '../rbac/permission.service';
import { PERMISSIONS } from '../rbac/permissions.constants';
import { ThemeService } from '../services/theme.service';

interface NavItem {
  label: string;
  route: string;
  requiredPermissions: readonly string[];
}

@Component({
  selector: 'app-main-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <aside class="sidebar" aria-label="Primary navigation">
        <div class="brand">
          <span class="brand-title">Church Platform</span>
          <span class="brand-subtitle">Operations Suite</span>
        </div>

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

        <div class="sidebar-footer">
          <div class="user-summary">
            <span class="user-name">{{ user()?.fullName ?? 'Guest' }}</span>
            <span class="user-email">{{ user()?.email ?? '' }}</span>
          </div>
          <div class="footer-actions">
            <button type="button" class="btn btn-outline-light btn-sm footer-btn" (click)="themeService.toggle()">
              {{ themeService.theme() === 'light' ? 'Dark mode' : 'Light mode' }}
            </button>
            <button type="button" class="btn btn-outline-light btn-sm footer-btn" (click)="authService.logout()">
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .shell {
      display: grid;
      grid-template-columns: 260px 1fr;
      min-height: 100vh;
    }

    .sidebar {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      display: flex;
      flex-direction: column;
      padding: var(--space-5);
      gap: var(--space-6);
    }

    .brand {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      padding-bottom: var(--space-4);
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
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

    .nav-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      flex: 1;
    }

    .nav-link {
      color: var(--text-muted-on-dark);
      text-decoration: none;
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md);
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
    }

    .user-summary {
      display: flex;
      flex-direction: column;
    }

    .user-name {
      font-size: 0.875rem;
      font-weight: 600;
    }

    .user-email {
      font-size: 0.75rem;
      color: var(--text-muted-on-dark);
    }

    .footer-actions {
      display: flex;
      gap: var(--space-2);
    }

    .footer-btn {
      flex: 1;
    }

    .content {
      padding: var(--space-6);
      max-width: 1440px;
      width: 100%;
    }

    @media (max-width: 900px) {
      .shell {
        grid-template-columns: 1fr;
      }

      .sidebar {
        padding: var(--space-4);
      }
    }
  `]
})
export class MainShellComponent {
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  private readonly permissionService = inject(PermissionService);

  protected readonly user = this.authService.user;

  private readonly navItems: readonly NavItem[] = [
    {
      label: 'Communications',
      route: '/communications',
      requiredPermissions: [
        PERMISSIONS.communications.projectsRead,
        PERMISSIONS.communications.assetsRead,
        PERMISSIONS.communications.tasksRead
      ]
    }
  ];

  protected readonly visibleNavItems = computed(() =>
    this.navItems.filter((item) => this.permissionService.hasAnyPermission(item.requiredPermissions))
  );
}
