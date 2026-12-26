import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SermonItem } from '../models/landing.models';

@Component({
  selector: 'app-recent-sermons-grid',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid-3">
      @for (sermon of sermons(); track sermon.id) {
        <article class="card sermon-card">
          <div class="sermon-cover">
            <img
              class="sermon-image"
              [src]="sermon.imageUrl"
              [alt]="sermon.imageAlt"
              [style.object-position]="sermon.imagePosition ?? 'center 25%'"
              loading="lazy"
              decoding="async" />
            <div class="sermon-cover-scrim" aria-hidden="true">
              <span class="cover-ref">{{ sermon.scriptureRef }}</span>
            </div>
          </div>

          <div class="sermon-body">
            <h3 class="sermon-title">{{ sermon.title }}</h3>
            <p class="sermon-excerpt">{{ sermon.excerpt }}</p>

            <div class="sermon-footer">
              <span class="text-muted">{{ sermon.preacher }} · {{ sermon.dateLabel }}</span>
              <a [routerLink]="sermon.slug ? ['/sermones', sermon.slug] : ['/sermones']" class="sermon-link font-heading">Ver sermón &rarr;</a>
            </div>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .sermon-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);
    }

    .sermon-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-md);
    }

    .sermon-cover {
      position: relative;
      aspect-ratio: 16 / 9;
      background-color: var(--surface-sidebar);
      overflow: hidden;
    }

    .sermon-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 350ms ease;
    }

    .sermon-card:hover .sermon-image {
      transform: scale(1.03);
    }

    .sermon-cover-scrim {
      position: absolute;
      inset: 0;
      padding: var(--space-3) var(--space-4);
      background: linear-gradient(to bottom, rgba(var(--scrim-rgb), 0.55) 0%, transparent 45%, rgba(var(--scrim-rgb), 0.35) 100%);
      display: flex;
      align-items: flex-start;
    }

    .cover-ref {
      font-family: var(--font-heading);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: var(--brand-white);
      background-color: rgba(var(--scrim-rgb), 0.74);
      backdrop-filter: blur(6px);
      padding: 0.28rem 0.78rem;
      border-radius: var(--radius-pill);
    }

    .sermon-body {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex: 1;
    }

    .sermon-title {
      font-size: 1.05rem;
      color: var(--text-primary);
      line-height: 1.35;
    }

    .sermon-excerpt {
      font-size: 0.875rem;
      font-weight: 300;
      color: var(--text-secondary);
      line-height: 1.65;
      flex: 1;
    }

    .sermon-footer {
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-3);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      font-size: 0.78rem;
    }

    .sermon-link {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--accent-primary);
      white-space: nowrap;
    }

    @media (max-width: 640px) {
      .sermon-body {
        padding: var(--space-4);
        gap: var(--space-2);
      }

      .sermon-title {
        font-size: 0.98rem;
      }

      .sermon-excerpt {
        font-size: 0.84rem;
        line-height: 1.55;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .sermon-footer {
        flex-wrap: wrap;
        font-size: 0.75rem;
      }
    }
  `]
})
export class RecentSermonsGridComponent {
  readonly sermons = input.required<readonly SermonItem[]>();
}
