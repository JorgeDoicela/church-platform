import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TopNavbarIconComponent } from './top-navbar.icons';
import { NavbarUser, NavbarUserMenuItem } from './top-navbar.models';

@Component({
  selector: 'app-top-navbar-user-menu',
  standalone: true,
  imports: [RouterLink, TopNavbarIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .user-trigger {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      height: 38px;
      padding: 0.2rem 0.75rem 0.2rem 0.25rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--nb-bd);
      background: transparent;
      color: var(--nb-fg);
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast);
    }

    .user-trigger:hover,
    .user-trigger.is-open {
      background: var(--nb-hov);
      border-color: var(--nb-div);
    }

    .user-avatar {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-pill);
      background: var(--accent-primary);
      color: var(--accent-on-primary);
      font: 700 0.72rem/1 var(--font-heading);
      display: grid;
      place-items: center;
      overflow: hidden;
      flex-shrink: 0;
    }

    .user-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .user-name {
      font: 600 0.78rem/1 var(--font-heading);
      max-width: 130px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .user-chevron {
      font-size: 0.85rem;
      color: var(--nb-mut);
      transition: transform var(--transition-fast);
    }

    .user-chevron.is-rotated {
      transform: rotate(180deg);
    }

    .user-dropdown {
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      min-width: 248px;
      padding: var(--space-2);
      border-radius: var(--radius-lg);
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-md);
      z-index: 60;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .user-summary {
      padding: var(--space-2) var(--space-3) var(--space-3);
      border-bottom: 1px solid var(--border-subtle);
      margin-bottom: var(--space-1);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .user-summary-name {
      font: 700 0.86rem/1.3 var(--font-heading);
      color: var(--text-primary);
    }

    .user-summary-sub {
      font: 400 0.76rem/1.35 var(--font-sans);
      color: var(--text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .user-divider {
      height: 1px;
      background: var(--border-subtle);
      margin: var(--space-1) 0;
    }

    .menu-item {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      width: 100%;
      padding: 0.6rem var(--space-3);
      border-radius: var(--radius-md);
      border: 0;
      background: transparent;
      color: var(--text-primary);
      text-decoration: none;
      text-align: left;
      cursor: pointer;
      font: 500 0.84rem/1.25 var(--font-sans);
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .menu-item:hover:not(:disabled) {
      background: var(--surface-elevated);
      color: var(--accent-primary);
    }

    .menu-item.is-danger {
      color: var(--status-danger-text);
    }

    .menu-item.is-danger:hover:not(:disabled) {
      background: var(--status-danger-bg);
      color: var(--status-danger-text);
    }

    .menu-item:disabled {
      opacity: 0.45;
      pointer-events: none;
    }

    .menu-item-icon {
      font-size: 0.95rem;
      color: inherit;
    }

    .menu-item-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .menu-item-desc {
      font-size: 0.74rem;
      color: var(--text-secondary);
    }

    @media (max-width: 640px) {
      .user-name,
      .user-chevron {
        display: none;
      }

      .user-trigger {
        padding: 0.2rem;
      }
    }
  `],
  template: `
    <button
      type="button"
      class="user-trigger"
      [class.is-open]="open()"
      [attr.aria-expanded]="open()"
      aria-haspopup="menu"
      aria-controls="top-navbar-user-menu"
      [attr.aria-label]="'Menú de usuario de ' + user().name"
      (click)="toggle.emit()">
      <span class="user-avatar" aria-hidden="true">
        @if (user().avatarUrl; as avatar) {
          <img [src]="avatar" [alt]="user().name" width="30" height="30" decoding="async" />
        } @else {
          {{ computedInitials() }}
        }
      </span>
      <span class="user-name">{{ firstName() }}</span>
      <app-top-navbar-icon class="user-chevron" [class.is-rotated]="open()" name="chevron-down" />
    </button>

    @if (open()) {
      <div id="top-navbar-user-menu" class="user-dropdown" role="menu">
        <div class="user-summary">
          <span class="user-summary-name">{{ user().name }}</span>
          @if (user().subtitle) {
            <span class="user-summary-sub">{{ user().subtitle }}</span>
          }
        </div>

        @for (item of items(); track item.id) {
          @if (item.dividerBefore) {
            <div class="user-divider" role="separator"></div>
          }

          @if (item.kind === 'route' && item.route) {
            <a
              class="menu-item"
              [class.is-danger]="item.danger"
              [routerLink]="item.route"
              role="menuitem"
              (click)="onSelect(item)">
              @if (item.icon) {
                <app-top-navbar-icon class="menu-item-icon" [name]="item.icon" />
              }
              <span class="menu-item-copy">
                <span>{{ item.label }}</span>
                @if (item.description) {
                  <span class="menu-item-desc">{{ item.description }}</span>
                }
              </span>
            </a>
          } @else {
            <button
              type="button"
              class="menu-item"
              [class.is-danger]="item.danger"
              [disabled]="item.disabled ?? false"
              role="menuitem"
              (click)="onSelect(item)">
              @if (item.icon) {
                <app-top-navbar-icon class="menu-item-icon" [name]="item.icon" />
              }
              <span class="menu-item-copy">
                <span>{{ item.label }}</span>
                @if (item.description) {
                  <span class="menu-item-desc">{{ item.description }}</span>
                }
              </span>
            </button>
          }
        }
      </div>
    }
  `
})
export class TopNavbarUserMenuComponent {
  readonly user = input.required<NavbarUser>();
  readonly items = input<readonly NavbarUserMenuItem[]>([]);
  readonly open = input(false);

  readonly toggle = output<void>();
  readonly itemSelected = output<NavbarUserMenuItem>();

  protected readonly firstName = computed(() => {
    const trimmed = this.user().name.trim();
    return trimmed.split(/\s+/)[0] || trimmed;
  });

  protected readonly computedInitials = computed(() => {
    const explicit = this.user().initials?.trim();
    if (explicit) {
      return explicit.slice(0, 2).toUpperCase();
    }
    const parts = this.user().name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'U';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  });

  protected onSelect(item: NavbarUserMenuItem): void {
    if (item.disabled) {
      return;
    }
    this.itemSelected.emit(item);
  }
}
