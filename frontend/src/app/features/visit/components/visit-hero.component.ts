import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { VisitPageContent } from '../models/visit.models';
import { NextServiceOccurrence } from '../utils/visit-schedule.util';

@Component({
  selector: 'app-visit-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="visit-hero" aria-labelledby="visit-page-heading">
      <img
        class="hero-bg"
        [src]="content().heroImageUrl"
        [alt]="content().heroImageAlt"
        fetchpriority="high"
        decoding="async" />
      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="visit-container hero-inner">
        <div class="hero-copy">
          @if (nextService(); as next) {
            <span class="hero-kicker">
              Próxima reunión: {{ next.relativeLabel }} · {{ next.schedule.dayLabel }} {{ next.schedule.timeLabel }}
            </span>
          }

          <h1 id="visit-page-heading" class="hero-title">{{ content().heroTitle }}</h1>
          <p class="hero-subtitle">{{ content().addressFull }}</p>

          <div class="hero-actions">
            <a
              class="btn btn-gold hero-btn"
              [href]="content().googleDirectionsUrl"
              target="_blank"
              rel="noopener noreferrer">
              <span>Cómo llegar</span>
              <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </a>

            <button type="button" class="btn btn-glass-dark hero-btn" (click)="copyAddressRequested.emit()">
              <span>{{ addressCopied() ? 'Dirección copiada' : 'Copiar dirección' }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .visit-hero {
      position: relative;
      min-height: clamp(440px, 58vh, 580px);
      display: flex;
      align-items: center;
      overflow: hidden;
      background-color: var(--surface-sidebar);
      color: var(--brand-white);
      padding: clamp(3.5rem, 6vw, 5.5rem) var(--public-section-x);
    }

    .visit-container {
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
    }

    .hero-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 42%;
    }

    .hero-scrim {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(
          95deg,
          rgba(var(--scrim-rgb), 0.9) 0%,
          rgba(var(--scrim-rgb), 0.7) 52%,
          rgba(var(--scrim-rgb), 0.36) 100%
        ),
        linear-gradient(to top, rgba(var(--scrim-rgb), 0.52) 0%, transparent 45%);
    }

    .hero-inner {
      position: relative;
      z-index: 1;
    }

    .hero-copy {
      max-width: 680px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-4);
    }

    .hero-kicker {
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--brand-gold);
    }

    .hero-title {
      font-size: clamp(2.4rem, 4.4vw, 3.8rem);
      font-weight: 700;
      line-height: 1.06;
      letter-spacing: -0.025em;
      color: var(--brand-white);
    }

    .hero-subtitle {
      font-size: clamp(1rem, 1.15vw, 1.12rem);
      font-weight: 300;
      line-height: 1.65;
      color: rgba(255, 255, 255, 0.86);
      max-width: 48ch;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      margin-top: var(--space-3);
    }

    .hero-btn {
      min-height: 46px;
      padding-inline: 1.5rem;
    }

    @media (max-width: 640px) {
      .visit-hero {
        min-height: 360px;
        padding: 3rem 1rem 2.5rem;
      }

      .hero-copy {
        gap: var(--space-3);
      }

      .hero-kicker {
        font-size: 0.66rem;
        letter-spacing: 0.1em;
      }

      .hero-title {
        font-size: clamp(1.75rem, 7vw, 2.2rem);
        line-height: 1.1;
      }

      .hero-subtitle {
        font-size: 0.9rem;
        line-height: 1.55;
      }

      .hero-actions {
        margin-top: var(--space-1);
        gap: var(--space-2);
      }

      .hero-btn {
        min-height: 40px;
        padding-inline: 1.15rem;
        font-size: 0.84rem;
      }
    }
  `]
})
export class VisitHeroComponent {
  readonly content = input.required<VisitPageContent>();
  readonly nextService = input<NextServiceOccurrence | null>(null);
  readonly addressCopied = input(false);

  readonly copyAddressRequested = output<void>();
}
