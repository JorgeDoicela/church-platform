import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal
} from '@angular/core';
import { HeroSlide } from '../models/landing.models';

@Component({
  selector: 'app-landing-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (activeSlide(); as slide) {
      <section
        class="hero"
        aria-roledescription="carousel"
        aria-label="Destacados principales"
        (pointerenter)="paused.set(true)"
        (pointerleave)="paused.set(false)"
        (focusin)="paused.set(true)"
        (focusout)="paused.set(false)">
        @for (item of slides(); track item.id; let idx = $index) {
          <img
            class="hero-image"
            [class.is-visible]="idx === currentIndex()"
            [src]="item.imageUrl"
            [style.object-position]="item.imagePosition ?? 'center 30%'"
            alt=""
            aria-hidden="true"
            decoding="async" />
        }

        <div class="hero-scrim" aria-hidden="true"></div>

        <div class="hero-inner">
          <div class="hero-bottom-bar">
            <div class="hero-content">
              <h1 class="hero-title">
                <span>{{ slide.title }}</span>
                <em class="hero-accent">{{ slide.accentTitle }}</em>
              </h1>

              <p class="hero-subtitle">{{ slide.subtitle }}</p>

              <div class="hero-actions">
                <a [href]="slide.primaryCtaHref" class="btn btn-gold hero-cta">
                  <span>{{ slide.primaryCtaLabel }}</span>
                  <svg class="cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </a>
                @if (slide.secondaryCtaLabel && slide.secondaryCtaHref) {
                  <a [href]="slide.secondaryCtaHref" class="btn btn-outline-light hero-cta hero-cta-glass">
                    {{ slide.secondaryCtaLabel }}
                  </a>
                }
              </div>
            </div>

            @if (slides().length > 1) {
              <div class="hero-controls">
                <button
                  type="button"
                  class="slide-arrow"
                  aria-label="Diapositiva anterior"
                  (click)="prev()">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>

                <div class="slide-dots" role="tablist" aria-label="Seleccionar diapositiva">
                  @for (item of slides(); track item.id; let idx = $index) {
                    <button
                      type="button"
                      role="tab"
                      class="slide-dot"
                      [class.is-active]="idx === currentIndex()"
                      [attr.aria-selected]="idx === currentIndex()"
                      [attr.aria-label]="'Ir a diapositiva ' + (idx + 1) + ': ' + item.title"
                      (click)="goTo(idx)">
                    </button>
                  }
                </div>

                <button
                  type="button"
                  class="slide-arrow"
                  aria-label="Siguiente diapositiva"
                  (click)="next()">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
            }
          </div>
        </div>
      </section>
    }
  `,
  styles: [`
    .hero {
      position: relative;
      min-height: clamp(560px, calc(100svh - 76px), 840px);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: var(--surface-sidebar);
      color: var(--brand-white);
    }

    .hero-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      opacity: 0;
      transform: scale(1.02);
      transition: opacity 600ms ease, transform 700ms ease;
    }

    .hero-image.is-visible {
      opacity: 1;
      transform: scale(1);
    }

    .hero-scrim {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(
          to top,
          rgba(var(--scrim-rgb), 0.90) 0%,
          rgba(var(--scrim-rgb), 0.62) 38%,
          rgba(var(--scrim-rgb), 0.16) 70%,
          rgba(var(--scrim-rgb), 0.06) 100%
        ),
        linear-gradient(
          to right,
          rgba(var(--scrim-rgb), 0.56) 0%,
          rgba(var(--scrim-rgb), 0.20) 45%,
          transparent 75%
        );
    }

    .hero-inner {
      position: relative;
      z-index: 1;
      flex: 1;
      width: 100%;
      padding: clamp(2.5rem, 5vw, 4rem) clamp(1.25rem, 3.5vw, 3.5rem) clamp(2.25rem, 4.5vw, 3.5rem);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
    }

    .hero-bottom-bar {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-6);
      width: 100%;
    }

    .hero-content {
      max-width: 680px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-4);
    }

    .hero-title {
      display: flex;
      flex-direction: column;
      gap: 0.12rem;
      font-size: clamp(2.35rem, 4.6vw, 3.85rem);
      font-weight: 700;
      line-height: 1.05;
      color: var(--brand-white);
      letter-spacing: -0.025em;
      text-shadow: 0 2px 24px rgba(0, 0, 0, 0.32);
    }

    .hero-accent {
      font-style: italic;
      font-weight: 500;
      color: var(--brand-gold);
    }

    .hero-subtitle {
      font-size: clamp(0.96rem, 1.2vw, 1.08rem);
      font-weight: 400;
      line-height: 1.65;
      color: rgba(255, 255, 255, 0.88);
      max-width: 50ch;
      text-shadow: 0 1px 12px rgba(0, 0, 0, 0.35);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      margin-top: var(--space-1);
    }

    .hero-cta {
      padding: 0.68rem 1.55rem;
    }

    .hero-cta-glass {
      background-color: rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(8px);
    }

    .cta-arrow {
      width: 16px;
      height: 16px;
    }

    .hero-controls {
      display: inline-flex;
      align-items: center;
      gap: var(--space-3);
      flex-shrink: 0;
      padding: 0.35rem 0.5rem;
      border-radius: var(--radius-pill);
      background-color: rgba(var(--scrim-rgb), 0.48);
      border: 1px solid rgba(255, 255, 255, 0.16);
      backdrop-filter: blur(10px);
    }

    @media (max-width: 860px) {
      .hero-bottom-bar {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    .slide-arrow {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-pill);
      border: 0;
      background: transparent;
      color: rgba(255, 255, 255, 0.8);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .slide-arrow:hover {
      background-color: rgba(255, 255, 255, 0.16);
      color: var(--brand-white);
    }

    .slide-arrow svg {
      width: 16px;
      height: 16px;
    }

    .slide-dots {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .slide-dot {
      width: 8px;
      height: 8px;
      padding: 0;
      border: 0;
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.38);
      cursor: pointer;
      transition: width var(--transition-fast), background-color var(--transition-fast);
    }

    .slide-dot.is-active {
      width: 26px;
      background-color: var(--brand-gold);
    }

    @media (prefers-reduced-motion: reduce) {
      .hero-image,
      .slide-dot {
        transition: none;
      }
    }
  `]
})
export class LandingHeroComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly slides = input.required<readonly HeroSlide[]>();
  readonly autoPlayMs = input(7000);

  protected readonly currentIndex = signal(0);
  protected readonly paused = signal(false);

  protected readonly activeSlide = computed<HeroSlide | null>(() => {
    const list = this.slides();
    if (list.length === 0) {
      return null;
    }
    return list[this.currentIndex() % list.length];
  });

  constructor() {
    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const count = this.slides().length;
      const intervalMs = this.autoPlayMs();
      if (count <= 1 || intervalMs <= 0 || this.paused()) {
        return;
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      const timerId = window.setInterval(() => {
        this.currentIndex.update((i) => (i + 1) % count);
      }, intervalMs);

      onCleanup(() => window.clearInterval(timerId));
    });
  }

  protected next(): void {
    const count = this.slides().length;
    if (count > 0) {
      this.currentIndex.update((i) => (i + 1) % count);
    }
  }

  protected prev(): void {
    const count = this.slides().length;
    if (count > 0) {
      this.currentIndex.update((i) => (i - 1 + count) % count);
    }
  }

  protected goTo(index: number): void {
    this.currentIndex.set(index);
  }
}
