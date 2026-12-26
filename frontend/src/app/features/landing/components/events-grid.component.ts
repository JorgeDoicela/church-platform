import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ChurchEventItem } from '../models/landing.models';

@Component({
  selector: 'app-events-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="events-grid grid-3">
      @for (event of events(); track event.id) {
        <article class="card event-card">
          <div class="event-media">
            <img
              class="event-image"
              [src]="event.imageUrl"
              [alt]="event.imageAlt"
              [style.object-position]="event.imagePosition ?? 'center 25%'"
              loading="lazy"
              decoding="async" />
          </div>

          <div class="event-body">
            <span class="event-date">{{ event.dateLabel }}</span>
            <h3 class="event-title">{{ event.title }}</h3>

            <ul class="event-meta">
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
                <span>{{ event.timeRange }}</span>
              </li>
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{{ event.location }}</span>
              </li>
            </ul>

            <p class="event-description">{{ event.description }}</p>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .events-grid {
      gap: var(--space-6);
    }

    .event-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);
    }

    .event-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }

    .event-media {
      aspect-ratio: 16 / 9;
      background-color: var(--surface-sidebar);
      overflow: hidden;
    }

    .event-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 320ms ease;
    }

    .event-card:hover .event-image {
      transform: scale(1.04);
    }

    .event-body {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex: 1;
    }

    .event-date {
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: var(--status-warning-text);
    }

    .event-title {
      font-size: 1.15rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text-primary);
    }

    .event-meta {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .event-meta li {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      font-size: 0.84rem;
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .event-meta svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
      margin-top: 2px;
      color: var(--status-warning-text);
    }

    .event-description {
      font-size: 0.9rem;
      font-weight: 300;
      color: var(--text-secondary);
      line-height: 1.65;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    @media (max-width: 640px) {
      .events-grid {
        gap: var(--space-4);
      }

      .event-body {
        padding: var(--space-4);
        gap: var(--space-2);
      }

      .event-title {
        font-size: 1rem;
      }

      .event-meta li {
        font-size: 0.8rem;
      }

      .event-description {
        font-size: 0.84rem;
        line-height: 1.55;
      }
    }
  `]
})
export class EventsGridComponent {
  readonly events = input.required<readonly ChurchEventItem[]>();
}
