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
            alt=""
            aria-hidden="true"
            decoding="async" />
        }

        <div class="hero-scrim" aria-hidden="true"></div>

        <div class="hero-inner">
          <div class="hero-content">
            <span class="hero-pill">
              <span class="hero-pill-dot" aria-hidden="true"></span>
              <span>{{ slide.badge }}</span>
            </span>

            <h1 class="hero-title">
              <span>{{ slide.title }}</span>
              <em class="hero-accent">{{ slide.accentTitle }}</em>
            </h1>

            <p class="hero-subtitle">{{ slide.subtitle }}</p>

            <div class="hero-actions">
              <a [href]="slide.primaryCtaHref" class="btn btn-gold">
                <span>{{ slide.primaryCtaLabel }}</span>
                <svg class="cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </a>
              @if (slide.secondaryCtaLabel && slide.secondaryCtaHref) {
                <a [href]="slide.secondaryCtaHref" class="btn btn-outline-light">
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
          to right,
          rgba(var(--brand-navy-rgb), 0.84) 0%,
          rgba(var(--brand-navy-rgb), 0.56) 44%,
          rgba(var(--brand-navy-rgb), 0.16) 100%
        ),
        linear-gradient(
          to top,
          rgba(var(--brand-navy-rgb), 0.72) 0%,
          rgba(var(--brand-navy-rgb), 0.12) 34%,
          transparent 65%
        );
    }

    .hero-inner {
      position: relative;
      z-index: 1;
      flex: 1;
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: clamp(3.5rem, 7vw, 5.5rem) clamp(1.25rem, 3.5vw, 3.5rem) clamp(2rem, 4vw, 3rem);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: var(--space-8);
    }

    .hero-content {
      margin: auto 0;
      max-width: 720px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-4);
    }

    .hero-pill {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: 0.36rem 0.9rem;
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.10);
      border: 1px solid rgba(255, 255, 255, 0.22);
      backdrop-filter: blur(8px);
      font-family: var(--font-heading);
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: var(--brand-white);
    }

    .hero-pill-dot {
      width: 7px;
      height: 7px;
      border-radius: var(--radius-pill);
      background-color: var(--brand-gold);
      flex-shrink: 0;
    }

    .hero-title {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      font-size: clamp(2.25rem, 4.4vw, 3.55rem);
      font-weight: 700;
      line-height: 1.08;
      color: var(--brand-white);
      letter-spacing: -0.025em;
    }

    .hero-accent {
      font-style: italic;
      font-weight: 600;
      color: var(--brand-gold);
    }

    .hero-subtitle {
      font-size: 1.05rem;
      font-weight: 300;
      line-height: 1.7;
      color: rgba(255, 255, 255, 0.86);
      max-width: 52ch;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      margin-top: var(--space-2);
    }

    .cta-arrow {
      width: 16px;
      height: 16px;
    }

    .hero-controls {
      display: inline-flex;
      align-items: center;
      gap: var(--space-3);
      align-self: flex-start;
      padding: 0.35rem 0.5rem;
      border-radius: var(--radius-pill);
      background-color: rgba(var(--brand-navy-rgb), 0.42);
      border: 1px solid rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(8px);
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
