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
        [class.is-dragging]="isDragging()"
        aria-roledescription="carousel"
        aria-label="Destacados principales"
        (pointerenter)="paused.set(true)"
        (pointerleave)="onPointerLeave()"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="resetDrag()"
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
            draggable="false"
            decoding="async" />
        }

        <div class="hero-scrim" aria-hidden="true"></div>

        <div class="hero-inner">
          <div class="hero-container">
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
          </div>
        </div>

        @if (slides().length > 1) {
          <div class="hero-indicators" role="tablist" aria-label="Diapositivas">
            @for (item of slides(); track item.id; let idx = $index) {
              <button
                type="button"
                role="tab"
                class="hero-indicator"
                [class.is-active]="idx === currentIndex()"
                [attr.aria-selected]="idx === currentIndex()"
                [attr.aria-label]="'Ir a diapositiva ' + (idx + 1) + ': ' + item.title"
                (click)="goToSlide(idx)">
              </button>
            }
          </div>
        }
      </section>
    }
  `,
  styleUrl: './landing-hero.component.scss'
})
export class LandingHeroComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly slides = input.required<readonly HeroSlide[]>();
  readonly autoPlayMs = input(4500);

  protected readonly currentIndex = signal(0);
  protected readonly paused = signal(false);
  protected readonly isDragging = signal(false);

  private activePointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;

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

  protected goToSlide(index: number): void {
    const count = this.slides().length;
    if (count > 0) {
      this.currentIndex.set(((index % count) + count) % count);
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.slides().length <= 1 || (event.pointerType === 'mouse' && event.button !== 0)) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button')) {
      return;
    }

    this.activePointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.paused.set(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - this.dragStartX;
    const deltaY = event.clientY - this.dragStartY;

    if (!this.isDragging()) {
      if (Math.abs(deltaX) < 10 || Math.abs(deltaX) <= Math.abs(deltaY)) {
        return;
      }
      this.isDragging.set(true);
      (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - this.dragStartX;
    const count = this.slides().length;
    if (this.isDragging() && count > 1 && Math.abs(deltaX) >= 48) {
      if (deltaX < 0) {
        this.currentIndex.update((i) => (i + 1) % count);
      } else {
        this.currentIndex.update((i) => (i - 1 + count) % count);
      }
    }

    this.resetDrag();
    if (event.pointerType !== 'mouse') {
      this.paused.set(false);
    }
  }

  protected onPointerLeave(): void {
    this.paused.set(false);
    if (!this.isDragging()) {
      this.resetDrag();
    }
  }

  protected resetDrag(): void {
    this.activePointerId = null;
    this.isDragging.set(false);
  }
}
