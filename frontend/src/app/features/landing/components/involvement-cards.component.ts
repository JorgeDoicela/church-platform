import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InvolvementCardItem } from '../models/landing.models';

@Component({
  selector: 'app-involvement-cards',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="involvement-accordion" (mouseleave)="activeIndex.set(null)">
      @for (card of cards(); track card.id; let idx = $index) {
        <article
          class="involvement-card"
          [class.is-expanded]="activeIndex() === idx"
          [class.is-dimmed]="activeIndex() !== null && activeIndex() !== idx"
          (mouseenter)="activeIndex.set(idx)"
          (focusin)="activeIndex.set(idx)"
          (focusout)="onFocusOut($event)">
          <img
            class="card-bg"
            [src]="card.imageUrl"
            [alt]="card.imageAlt"
            [style.object-position]="card.imagePosition ?? 'center 25%'"
            loading="lazy"
            decoding="async" />
          <div class="card-scrim" aria-hidden="true"></div>

          <div class="card-content">
            <span class="card-icon" aria-hidden="true">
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

              @if (card.description) {
                <div class="card-desc-collapse">
                  <p class="card-desc">{{ card.description }}</p>
                </div>
              }

              @if (card.route) {
                <a class="btn btn-glass-dark card-cta" [routerLink]="card.route">
                  <span>{{ card.ctaLabel }}</span>
                  <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </a>
              } @else {
                <a
                  class="btn btn-glass-dark card-cta"
                  [href]="card.href"
                  [attr.target]="card.external ? '_blank' : null"
                  [attr.rel]="card.external ? 'noopener noreferrer' : null">
                  <span>{{ card.ctaLabel }}</span>
                  <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </a>
              }
            </div>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .involvement-accordion {
      display: flex;
      gap: var(--space-6);
      align-items: stretch;
    }

    .involvement-card {
      position: relative;
      flex: 1 1 0%;
      min-width: 0;
      min-height: clamp(340px, 38vw, 440px);
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
      display: flex;
      transition: flex 520ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms ease;
    }

    .involvement-card.is-expanded {
      flex: 1.55 1 0%;
    }

    .involvement-card.is-dimmed .card-scrim {
      opacity: 0.92;
    }

    .card-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .involvement-card.is-expanded .card-bg {
      transform: scale(1.04);
    }

    .card-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.92) 0%,
        rgba(var(--scrim-rgb), 0.48) 52%,
        rgba(var(--scrim-rgb), 0.24) 100%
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

    .card-icon {
      display: inline-flex;
      color: var(--brand-gold);
    }

    .card-icon svg {
      width: 28px;
      height: 28px;
    }

    .card-bottom {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
      max-width: 460px;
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

    .card-desc-collapse {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease;
    }

    .involvement-card.is-expanded .card-desc-collapse {
      grid-template-rows: 1fr;
      opacity: 1;
    }

    .card-desc {
      overflow: hidden;
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.6;
      color: rgba(255, 255, 255, 0.88);
    }

    .card-cta {
      margin-top: var(--space-1);
    }

    @media (max-width: 900px) {
      .involvement-accordion {
        flex-direction: column;
        gap: var(--space-4);
      }

      .involvement-card,
      .involvement-card.is-expanded {
        flex: none;
        min-height: 260px;
        border-radius: var(--radius-lg);
      }

      .card-content {
        padding: var(--space-5);
      }

      .card-icon svg {
        width: 22px;
        height: 22px;
      }

      .card-bottom {
        gap: var(--space-2);
      }

      .card-eyebrow {
        font-size: 0.66rem;
      }

      .card-title {
        font-size: 1.25rem;
      }

      .card-desc-collapse {
        grid-template-rows: 1fr;
        opacity: 1;
      }

      .card-desc {
        font-size: 0.86rem;
        line-height: 1.5;
      }
    }
  `]
})
export class InvolvementCardsComponent {
  readonly cards = input.required<readonly InvolvementCardItem[]>();
  protected readonly activeIndex = signal<number | null>(null);

  protected onFocusOut(event: FocusEvent): void {
    const current = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (current && (!next || !current.contains(next))) {
      this.activeIndex.set(null);
    }
  }
}
