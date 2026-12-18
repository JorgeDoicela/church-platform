import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TopNavbarIconComponent } from './top-navbar.icons';
import { NavbarAnnouncement } from './top-navbar.models';

@Component({
  selector: 'app-top-navbar-announcement',
  standalone: true,
  imports: [RouterLink, TopNavbarIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .announcement-bar {
      width: 100%;
      background: var(--surface-sidebar);
      color: var(--text-on-dark);
      font-size: 0.8rem;
    }

    .tone-gold {
      background: var(--accent-gold);
      color: var(--brand-navy);
    }

    .tone-sky {
      background: var(--accent-sky);
      color: var(--brand-navy);
    }

    .tone-live {
      background: var(--brand-navy);
      color: var(--brand-white);
    }

    .announcement-inner {
      width: 100%;
      margin: 0 auto;
      padding: 0.5rem var(--public-section-x, clamp(1.25rem, 2.5vw, 2.5rem));
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-3);
      position: relative;
    }

    .announcement-content {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-3);
      text-align: center;
    }

    .announcement-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.16rem 0.6rem;
      border-radius: var(--radius-pill);
      font: 700 0.66rem/1.2 var(--font-heading);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: var(--accent-gold);
      color: var(--brand-navy);
    }

    .tone-live .announcement-badge {
      background: var(--status-live);
      color: var(--brand-white);
    }

    .tone-gold .announcement-badge,
    .tone-sky .announcement-badge {
      background: var(--brand-navy);
      color: var(--brand-white);
    }

    .announcement-message {
      font-weight: 500;
    }

    .announcement-link {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font: 700 0.74rem/1 var(--font-heading);
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: inherit;
      background: transparent;
      border: 0;
      padding: 0.25rem 0.65rem;
      border-radius: var(--radius-pill);
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
    }

    .announcement-close {
      position: absolute;
      right: var(--public-section-x, clamp(1.25rem, 2.5vw, 2.5rem));
      top: 50%;
      transform: translateY(-50%);
      width: 28px;
      height: 28px;
      border-radius: var(--radius-pill);
      border: 0;
      background: transparent;
      color: inherit;
      display: grid;
      place-items: center;
      cursor: pointer;
      opacity: 0.8;
      transition: opacity var(--transition-fast);
    }

    .announcement-close:hover {
      opacity: 1;
    }

    .announcement-close svg {
      width: 14px;
      height: 14px;
    }

    @media (max-width: 640px) {
      .announcement-inner {
        padding-right: 2.75rem;
        justify-content: flex-start;
      }

      .announcement-content {
        justify-content: flex-start;
        text-align: left;
      }
    }
  `],
  template: `
    <div
      class="announcement-bar"
      [class.tone-navy]="(banner().tone ?? 'navy') === 'navy'"
      [class.tone-gold]="banner().tone === 'gold'"
      [class.tone-sky]="banner().tone === 'sky'"
      [class.tone-live]="banner().tone === 'live'"
      role="region"
      aria-label="Anuncio">
      <div class="announcement-inner" [style.max-width]="maxWidth()">
        <div class="announcement-content">
          @if (banner().badge) {
            <span class="announcement-badge">{{ banner().badge }}</span>
          }
          <span class="announcement-message">{{ banner().message }}</span>
          @if (banner().actionLabel) {
            @if (banner().actionRoute) {
              <a
                class="announcement-link"
                [routerLink]="banner().actionRoute"
                (click)="actionClick.emit(banner())">
                <span>{{ banner().actionLabel }}</span>
                <app-top-navbar-icon name="arrow-right" />
              </a>
            } @else if (banner().actionHref) {
              <a
                class="announcement-link"
                [href]="banner().actionHref"
                target="_blank"
                rel="noopener noreferrer"
                (click)="actionClick.emit(banner())">
                <span>{{ banner().actionLabel }}</span>
                <app-top-navbar-icon name="external" />
              </a>
            } @else {
              <button
                type="button"
                class="announcement-link"
                (click)="actionClick.emit(banner())">
                <span>{{ banner().actionLabel }}</span>
                <app-top-navbar-icon name="arrow-right" />
              </button>
            }
          }
        </div>

        @if (banner().dismissible) {
          <button
            type="button"
            class="announcement-close"
            aria-label="Cerrar anuncio"
            (click)="dismiss.emit(banner())">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
      </div>
    </div>
  `
})
export class TopNavbarAnnouncementComponent {
  readonly banner = input.required<NavbarAnnouncement>();
  readonly maxWidth = input<string | null>(null);

  readonly actionClick = output<NavbarAnnouncement>();
  readonly dismiss = output<NavbarAnnouncement>();
}
