import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicSermonSummary } from '../models/sermons.models';
import {
  DEFAULT_SERMON_COVER,
  formatSermonDate,
  formatSermonDuration
} from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-card',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card sermon-card">
      <a class="sermon-cover" [routerLink]="['/sermones', sermon().slug]" [attr.aria-label]="'Ver sermón: ' + sermon().title">
        <img
          class="sermon-image"
          [src]="coverUrl()"
          [alt]="sermon().title"
          loading="lazy"
          decoding="async" />

        <div class="sermon-cover-scrim">
          @if (durationLabel(); as dur) {
            <span class="cover-duration">{{ dur }}</span>
          }
        </div>
      </a>

      <div class="sermon-body">
        <div class="sermon-meta-top">
          <span class="sermon-series">{{ sermon().seriesTitle || 'Enseñanza' }}</span>
          <span class="sermon-date">{{ dateLabel() }}</span>
        </div>

        <h3 class="sermon-title">
          <a [routerLink]="['/sermones', sermon().slug]">{{ sermon().title }}</a>
        </h3>

        @if (sermon().summary) {
          <p class="sermon-summary">{{ sermon().summary }}</p>
        }

        <div class="sermon-footer">
          <span class="text-muted">{{ sermon().speakerName }}</span>
          <a [routerLink]="['/sermones', sermon().slug]" class="sermon-link font-heading">
            Ver sermón &rarr;
          </a>
        </div>
      </div>
    </article>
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
      display: block;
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
      padding: var(--space-3);
      background: linear-gradient(to top, rgba(var(--scrim-rgb), 0.65) 0%, transparent 45%);
      display: flex;
      align-items: flex-end;
      justify-content: flex-end;
    }

    .cover-duration {
      font-family: var(--font-heading);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--brand-white);
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.7);
    }

    .sermon-series {
      font-family: var(--font-heading);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--status-warning-text);
    }

    .sermon-body {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex: 1;
    }

    .sermon-meta-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .sermon-date {
      font-family: var(--font-heading);
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.07em;
      color: var(--text-secondary);
    }

    .sermon-title {
      font-size: 1.05rem;
      line-height: 1.35;
      color: var(--text-primary);
    }

    .sermon-title a {
      color: inherit;
      text-decoration: none;
    }

    .sermon-title a:hover {
      color: var(--accent-primary);
    }

    .sermon-summary {
      font-size: 0.875rem;
      font-weight: 300;
      color: var(--text-secondary);
      line-height: 1.65;
      flex: 1;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .sermon-footer {
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-3);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      font-size: 0.8rem;
    }

    .sermon-link {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--accent-primary);
      text-decoration: none;
      white-space: nowrap;
    }
  `]
})
export class SermonCardComponent {
  readonly sermon = input.required<PublicSermonSummary>();

  protected readonly coverUrl = computed(() => this.sermon().thumbnailUrl || DEFAULT_SERMON_COVER);
  protected readonly dateLabel = computed(() => formatSermonDate(this.sermon().preachedOn));
  protected readonly durationLabel = computed(() => formatSermonDuration(this.sermon().durationSeconds));
}
