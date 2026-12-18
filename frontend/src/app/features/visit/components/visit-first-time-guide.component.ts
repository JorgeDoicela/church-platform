import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FirstVisitHighlight } from '../models/visit.models';

@Component({
  selector: 'app-visit-first-time-guide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="highlights-grid">
      @for (item of highlights(); track item.id) {
        <article class="highlight-item">
          <span class="highlight-icon" aria-hidden="true">
            @switch (item.icon) {
              @case ('clock') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              }
              @case ('heart') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              }
              @case ('users') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              }
              @case ('shield') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                </svg>
              }
            }
          </span>
          <div class="highlight-copy">
            <h3 class="highlight-title">{{ item.title }}</h3>
            <p class="highlight-desc">{{ item.description }}</p>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .highlights-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(1.5rem, 3vw, 2.5rem);
    }

    .highlight-item {
      display: flex;
      align-items: flex-start;
      gap: var(--space-5);
      padding: clamp(1.5rem, 2.5vw, 2rem);
      border-radius: var(--radius-xl);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
    }

    .highlight-icon {
      color: var(--accent-primary);
      display: inline-flex;
      padding-top: 2px;
      flex-shrink: 0;
    }

    .highlight-icon svg {
      width: 26px;
      height: 26px;
    }

    .highlight-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .highlight-title {
      font-size: 1.08rem;
      color: var(--text-primary);
    }

    .highlight-desc {
      font-size: 0.92rem;
      color: var(--text-secondary);
      line-height: 1.7;
    }

    @media (max-width: 820px) {
      .highlights-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class VisitFirstTimeGuideComponent {
  readonly highlights = input.required<readonly FirstVisitHighlight[]>();
}
