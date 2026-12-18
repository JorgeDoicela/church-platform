import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SermonItem } from '../models/landing.models';

@Component({
  selector: 'app-featured-sermon-card',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card card-elevated featured-card">
      <div class="featured-body">
        <div class="meta-row">
          <span class="badge badge-navy">{{ sermon().seriesTag }}</span>
          <span class="eyebrow">{{ sermon().dateLabel }}</span>
        </div>

        <h3 class="featured-title">{{ sermon().title }}</h3>
        <p class="featured-excerpt">{{ sermon().excerpt }}</p>

        <div class="featured-footer">
          <div class="preacher-info">
            <span class="preacher-avatar font-heading" aria-hidden="true">
              {{ sermon().preacher.slice(0, 2).toUpperCase() }}
            </span>
            <div>
              <strong class="preacher-name">{{ sermon().preacher }}</strong>
              <span class="text-muted preacher-role">{{ sermon().preacherRole }} · {{ sermon().scriptureRef }}</span>
            </div>
          </div>

          <div class="featured-actions">
            <a [routerLink]="sermon().slug ? ['/sermones', sermon().slug] : ['/sermones']" class="btn btn-primary btn-sm">Ver ahora</a>
            <a routerLink="/sermones" class="btn btn-secondary btn-sm">Todos los sermones</a>
          </div>
        </div>
      </div>

      <a class="featured-media" [routerLink]="sermon().slug ? ['/sermones', sermon().slug] : ['/sermones']" [attr.aria-label]="'Reproducir prédica: ' + sermon().title">
        <img
          class="featured-image"
          [src]="sermon().imageUrl"
          [alt]="sermon().imageAlt"
          [style.object-position]="sermon().imagePosition ?? 'center 20%'"
          loading="lazy"
          decoding="async" />
        <div class="featured-media-overlay">
          <span class="play-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.5v13l11-6.5-11-6.5Z" />
            </svg>
          </span>

          <div class="media-caption">
            <span class="media-ref">{{ sermon().seriesTag }} · {{ sermon().scriptureRef }}</span>
            <span class="media-script font-script">{{ sermon().title }}</span>
          </div>
        </div>
      </a>
    </article>
  `,
  styles: [`
    .featured-card {
      padding: 0;
      border-radius: var(--radius-xl);
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.05fr 1.1fr;
    }

    .featured-body {
      padding: clamp(2rem, 4vw, 3.25rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      justify-content: center;
    }

    .meta-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .badge-navy {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
    }

    .featured-title {
      font-size: clamp(1.45rem, 2.5vw, 1.95rem);
      color: var(--text-primary);
    }

    .featured-excerpt {
      color: var(--text-secondary);
      font-size: 0.96rem;
      font-weight: 300;
      line-height: 1.75;
    }

    .featured-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      margin-top: var(--space-3);
      flex-wrap: wrap;
    }

    .preacher-info {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .preacher-avatar {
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

    .preacher-name {
      display: block;
      font-size: 0.875rem;
      color: var(--text-primary);
    }

    .preacher-role {
      display: block;
      font-size: 0.78rem;
    }

    .featured-actions {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .featured-media {
      position: relative;
      min-height: 360px;
      background-color: var(--surface-sidebar);
      overflow: hidden;
      display: block;
      text-decoration: none;
    }

    .featured-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 320ms ease;
    }

    .featured-media:hover .featured-image {
      transform: scale(1.03);
    }

    .featured-media-overlay {
      position: absolute;
      inset: 0;
      padding: var(--space-6);
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.88) 0%,
        rgba(var(--scrim-rgb), 0.28) 52%,
        rgba(var(--scrim-rgb), 0.36) 100%
      );
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: flex-start;
    }

    .play-badge {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 70px;
      height: 70px;
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.94);
      color: var(--brand-navy);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-md);
      transition: transform var(--transition-fast), background-color var(--transition-fast);
    }

    .play-badge svg {
      width: 28px;
      height: 28px;
      margin-left: 2px;
    }

    .featured-media:hover .play-badge {
      transform: translate(-50%, -50%) scale(1.06);
      background-color: var(--brand-gold);
    }

    .media-caption {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .media-ref {
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: var(--brand-sky);
    }

    .media-script {
      font-size: clamp(1.85rem, 3vw, 2.45rem);
      line-height: 1.15;
      color: var(--brand-gold);
    }

    @media (max-width: 900px) {
      .featured-card {
        grid-template-columns: 1fr;
      }

      .featured-media {
        min-height: 260px;
        order: -1;
      }
    }
  `]
})
export class FeaturedSermonCardComponent {
  readonly sermon = input.required<SermonItem>();
}
