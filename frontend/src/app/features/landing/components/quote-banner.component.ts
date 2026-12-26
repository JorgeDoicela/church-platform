import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-quote-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="quote-banner" aria-label="Cita destacada">
      <img class="quote-bg" [src]="backgroundUrl()" alt="" aria-hidden="true" loading="lazy" decoding="async" />
      <div class="quote-scrim" aria-hidden="true"></div>

      <div class="quote-inner">
        <svg class="quote-icon" viewBox="0 0 36 28" fill="currentColor" aria-hidden="true">
          <path d="M0 16.4C0 8.5 4.8 2.9 13.4 0l2.1 4.1C10.4 6 8.3 8.8 7.9 12.8H15V28H0V16.4Zm21 0C21 8.5 25.8 2.9 34.4 0l2.1 4.1c-5.1 1.9-7.2 4.7-7.6 8.7H36V28H21V16.4Z" />
        </svg>
        <blockquote class="quote-text">“{{ quoteText() }}”</blockquote>
        <p class="quote-author">— {{ attribution() }}</p>
      </div>
    </section>
  `,
  styles: [`
    .quote-banner {
      position: relative;
      overflow: hidden;
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      padding: clamp(4.5rem, 8vw, 6.5rem) var(--space-6);
      text-align: center;
    }

    .quote-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      filter: blur(2px);
      transform: scale(1.04);
    }

    .quote-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg, rgba(var(--scrim-rgb), 0.90) 0%, rgba(var(--scrim-rgb), 0.80) 100%);
    }

    .quote-inner {
      position: relative;
      z-index: 1;
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .quote-icon {
      width: 34px;
      height: 26px;
      color: var(--brand-sky);
      opacity: 0.85;
    }

    .quote-text {
      margin: 0;
      font-size: clamp(1.3rem, 2.4vw, 1.8rem);
      font-weight: 300;
      font-style: italic;
      line-height: 1.55;
      color: var(--brand-white);
    }

    .quote-author {
      font-family: var(--font-heading);
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--brand-gold);
      letter-spacing: 0.05em;
    }

    @media (max-width: 640px) {
      .quote-banner {
        padding: 2.75rem var(--space-4);
      }

      .quote-icon {
        width: 24px;
        height: 18px;
      }

      .quote-text {
        font-size: 1.05rem;
        line-height: 1.5;
      }

      .quote-author {
        font-size: 0.78rem;
      }
    }
  `]
})
export class QuoteBannerComponent {
  readonly quoteText = input.required<string>();
  readonly attribution = input.required<string>();
  readonly backgroundUrl = input.required<string>();
}
