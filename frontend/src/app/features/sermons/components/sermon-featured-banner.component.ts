import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicSermonSummary } from '../models/sermons.models';
import {
  DEFAULT_SERMON_COVER,
  formatSermonDate,
  formatSermonDuration,
  getSpeakerInitials
} from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-featured-banner',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card featured-split">
      <div class="featured-copy">
        <div class="featured-meta">
          <span class="badge badge-gold">Destacado</span>
          @if (sermon().seriesTitle) {
            <span class="badge">{{ sermon().seriesTitle }}</span>
          }
          <span class="eyebrow">{{ dateLabel() }}</span>
        </div>

        <h2 class="featured-title">{{ sermon().title }}</h2>

        @if (sermon().summary) {
          <p class="featured-summary">{{ sermon().summary }}</p>
        }

        <div class="featured-footer">
          <div class="speaker-row">
            <span class="speaker-avatar font-heading" aria-hidden="true">{{ speakerInitials() }}</span>
            <div>
              <strong class="speaker-name">{{ sermon().speakerName }}</strong>
              <span class="text-muted speaker-sub">
                {{ sermon().speakerRole }}
                @if (sermon().scriptureReference) {
                  &middot; {{ sermon().scriptureReference }}
                }
                @if (durationLabel(); as dur) {
                  &middot; {{ dur }}
                }
              </span>
            </div>
          </div>

          <a [routerLink]="['/sermones', sermon().slug]" class="btn btn-primary">
            Ver sermón ahora
          </a>
        </div>
      </div>

      <a
        class="featured-media"
        [routerLink]="['/sermones', sermon().slug]"
        [attr.aria-label]="'Ver sermón destacado: ' + sermon().title">
        <img
          class="featured-img"
          [src]="coverUrl()"
          [alt]="sermon().title"
          decoding="async" />
        <div class="featured-scrim">
          <span class="featured-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
              <path d="M8 5.5v13l11-6.5-11-6.5Z" />
            </svg>
          </span>
        </div>
      </a>
    </article>
  `,
  styles: [`
    .featured-split {
      padding: 0;
      border-radius: var(--radius-xl);
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
    }

    .featured-copy {
      padding: clamp(1.75rem, 3.5vw, 3rem);
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: var(--space-4);
    }

    .featured-meta {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .featured-title {
      font-size: clamp(1.4rem, 2.5vw, 2rem);
      color: var(--text-primary);
    }

    .featured-summary {
      color: var(--text-secondary);
      line-height: 1.75;
      font-size: 0.96rem;
    }

    .featured-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
      margin-top: var(--space-2);
    }

    .speaker-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .speaker-avatar {
      width: 42px;
      height: 42px;
      border-radius: var(--radius-pill);
      background-color: var(--brand-navy);
      color: var(--brand-gold);
      border: 1px solid var(--brand-gold);
      display: grid;
      place-items: center;
      font-size: 0.8rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .speaker-name {
      display: block;
      font-size: 0.9rem;
      color: var(--text-primary);
    }

    .speaker-sub {
      display: block;
      font-size: 0.78rem;
    }

    .featured-media {
      position: relative;
      min-height: 320px;
      background-color: var(--surface-sidebar);
      overflow: hidden;
      display: block;
    }

    .featured-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 350ms ease;
    }

    .featured-media:hover .featured-img {
      transform: scale(1.03);
    }

    .featured-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(var(--scrim-rgb), 0.7), rgba(var(--scrim-rgb), 0.2));
      display: grid;
      place-items: center;
    }

    .featured-play {
      width: 68px;
      height: 68px;
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.94);
      color: var(--brand-navy);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-md);
      transition: transform var(--transition-fast), background-color var(--transition-fast);
    }

    .featured-media:hover .featured-play {
      transform: scale(1.07);
      background-color: var(--brand-gold);
    }

    @media (max-width: 960px) {
      .featured-split {
        grid-template-columns: 1fr;
      }

      .featured-media {
        min-height: 240px;
        order: -1;
      }
    }
  `]
})
export class SermonFeaturedBannerComponent {
  readonly sermon = input.required<PublicSermonSummary>();

  protected readonly coverUrl = computed(() => this.sermon().thumbnailUrl || DEFAULT_SERMON_COVER);
  protected readonly dateLabel = computed(() => formatSermonDate(this.sermon().preachedOn));
  protected readonly durationLabel = computed(() => formatSermonDuration(this.sermon().durationSeconds));
  protected readonly speakerInitials = computed(() => getSpeakerInitials(this.sermon().speakerName));
}
