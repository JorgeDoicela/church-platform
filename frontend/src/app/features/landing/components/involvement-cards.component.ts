import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { InvolvementCardItem } from '../models/landing.models';

@Component({
  selector: 'app-involvement-cards',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="involvement-grid grid-2">
      @for (card of cards(); track card.id) {
        <article class="involvement-card">
          <img
            class="card-bg"
            [src]="card.imageUrl"
            [alt]="card.imageAlt"
            [style.object-position]="card.imagePosition ?? 'center 25%'"
            loading="lazy"
            decoding="async" />
          <div class="card-scrim" aria-hidden="true"></div>

          <div class="card-content">
            <span class="icon-badge" aria-hidden="true">
              @switch (card.icon) {
                @case ('community') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                }
                @case ('globe') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
                  </svg>
                }
                @case ('calendar') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                }
                @case ('heart') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                  </svg>
                }
              }
            </span>

            <div class="card-bottom">
              <span class="card-eyebrow">{{ card.eyebrow }}</span>
              <h3 class="card-title">{{ card.title }}</h3>
              <a
                class="btn btn-outline-light btn-sm card-cta"
                [href]="card.href"
                [attr.target]="card.external ? '_blank' : null"
                [attr.rel]="card.external ? 'noopener noreferrer' : null">
                <span>{{ card.ctaLabel }}</span>
                <svg class="cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </a>
            </div>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .involvement-grid {
      gap: var(--space-6);
    }

    .involvement-card {
      position: relative;
      min-height: clamp(320px, 38vw, 420px);
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
      display: flex;
    }

    .card-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 360ms ease;
    }

    .involvement-card:hover .card-bg {
      transform: scale(1.04);
    }

    .card-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.92) 0%,
        rgba(var(--scrim-rgb), 0.50) 52%,
        rgba(var(--scrim-rgb), 0.28) 100%
      );
    }

    .card-content {
      position: relative;
      z-index: 1;
      width: 100%;
      padding: clamp(1.5rem, 3vw, 2.25rem);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      color: var(--brand-white);
    }

    .icon-badge {
      width: 46px;
      height: 46px;
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.22);
      backdrop-filter: blur(8px);
      display: grid;
      place-items: center;
      color: var(--brand-white);
    }

    .icon-badge svg {
      width: 20px;
      height: 20px;
    }

    .card-bottom {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
      max-width: 440px;
    }

    .card-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--brand-sky);
    }

    .card-title {
      font-size: clamp(1.5rem, 2.5vw, 2rem);
      font-weight: 700;
      line-height: 1.18;
      color: var(--brand-white);
    }

    .card-cta {
      margin-top: var(--space-1);
    }

    .cta-arrow {
      width: 14px;
      height: 14px;
    }
  `]
})
export class InvolvementCardsComponent {
  readonly cards = input.required<readonly InvolvementCardItem[]>();
}
