import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicSermonSummary } from '../models/sermons.models';
import {
  DEFAULT_SERMON_COVER,
  formatSermonDate,
  formatSermonDuration
} from '../utils/sermon-format.util';
import { SermonBillboardRailComponent } from './sermon-billboard-rail.component';

const AUTO_ADVANCE_MS = 8000;

@Component({
  selector: 'app-sermon-featured-banner',
  standalone: true,
  imports: [RouterLink, SermonBillboardRailComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './sermon-featured-banner.component.scss',
  template: `
    @if (activeSermon(); as current) {
      <section
        class="stream-billboard"
        [attr.aria-label]="'Sermón destacado: ' + current.title"
        (mouseenter)="paused.set(true)"
        (mouseleave)="paused.set(false)"
        (focusin)="paused.set(true)"
        (focusout)="paused.set(false)">

        <div class="billboard-stage" aria-hidden="true">
          @for (item of slides(); track item.id; let idx = $index) {
            <img
              class="billboard-bg"
              [class.is-active]="idx === safeIndex()"
              [src]="item.thumbnailUrl || defaultCover"
              alt=""
              [attr.fetchpriority]="idx === 0 ? 'high' : 'low'"
              decoding="async" />
          }
          <div class="billboard-scrim"></div>
        </div>

        <div class="billboard-content">
          <div class="billboard-main">
            <div class="billboard-kicker">
              <span class="kicker-tag">{{ current.isFeatured ? 'Sermón destacado' : 'Reciente' }}</span>
              @if (current.seriesTitle) {
                <span class="kicker-dot" aria-hidden="true">&middot;</span>
                @if (current.seriesSlug) {
                  <button
                    type="button"
                    class="kicker-series"
                    (click)="seriesSelected.emit(current.seriesSlug)">
                    {{ current.seriesTitle }}
                  </button>
                } @else {
                  <span class="kicker-series-text">{{ current.seriesTitle }}</span>
                }
              }
            </div>

            <h1 class="billboard-title">
              <a [routerLink]="['/sermones', current.slug]">{{ current.title }}</a>
            </h1>

            <div class="billboard-meta">
              <span class="meta-strong">{{ current.speakerName }}</span>
              @if (current.scriptureReference) {
                <span aria-hidden="true">&middot;</span>
                <span>{{ current.scriptureReference }}</span>
              }
              @if (durationLabel(); as dur) {
                <span aria-hidden="true">&middot;</span>
                <span>{{ dur }}</span>
              }
              <span aria-hidden="true">&middot;</span>
              <span>{{ dateLabel() }}</span>
              @if (platformLabel(); as platform) {
                <span aria-hidden="true">&middot;</span>
                <span>{{ platform }}</span>
              }
            </div>

            @if (current.summary) {
              <p class="billboard-summary">{{ current.summary }}</p>
            }

            <div class="billboard-actions">
              <a [routerLink]="['/sermones', current.slug]" class="btn stream-play-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
                <span>Reproducir</span>
              </a>

              @if (current.seriesSlug && current.seriesTitle) {
                <button
                  type="button"
                  class="btn btn-glass-dark stream-sec-btn"
                  (click)="seriesSelected.emit(current.seriesSlug)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="17" height="17" aria-hidden="true">
                    <path d="M4 6h16M4 12h16M4 18h10" />
                  </svg>
                  <span>Explorar serie</span>
                </button>
              } @else {
                <a [routerLink]="['/sermones', current.slug]" class="btn btn-glass-dark stream-sec-btn">
                  <span>Más información</span>
                </a>
              }
            </div>
          </div>

          @if (slides().length > 1) {
            <app-sermon-billboard-rail
              class="billboard-rail-slot"
              [slides]="slides()"
              [activeIndex]="safeIndex()"
              [paused]="paused()"
              (selected)="selectSlide($event)"
              (stepped)="step($event)" />
          }
        </div>
      </section>
    }
  `
})
export class SermonFeaturedBannerComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly sermons = input.required<readonly PublicSermonSummary[]>();
  readonly seriesSelected = output<string>();

  protected readonly defaultCover = DEFAULT_SERMON_COVER;
  protected readonly activeIndex = signal(0);
  protected readonly paused = signal(false);

  protected readonly slides = computed(() => this.sermons().slice(0, 4));
  protected readonly safeIndex = computed(() => {
    const len = this.slides().length;
    if (len === 0) {
      return 0;
    }
    return this.activeIndex() % len;
  });

  protected readonly activeSermon = computed<PublicSermonSummary | null>(
    () => this.slides()[this.safeIndex()] ?? null
  );

  protected readonly dateLabel = computed(() => formatSermonDate(this.activeSermon()?.preachedOn));
  protected readonly durationLabel = computed(() => formatSermonDuration(this.activeSermon()?.durationSeconds));

  protected readonly platformLabel = computed<string | null>(() => {
    const platform = this.activeSermon()?.videoPlatform;
    if (!platform || platform === 'None') {
      return null;
    }
    return platform === 'Other' ? 'HD' : platform;
  });

  constructor() {
    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const total = this.slides().length;
      const isPaused = this.paused();
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

      if (total <= 1 || isPaused || reducedMotion) {
        return;
      }

      const timer = window.setInterval(() => {
        this.activeIndex.update((i) => (i + 1) % total);
      }, AUTO_ADVANCE_MS);

      onCleanup(() => window.clearInterval(timer));
    });
  }

  protected selectSlide(index: number): void {
    this.activeIndex.set(index);
  }

  protected step(delta: number): void {
    const total = this.slides().length;
    if (total <= 1) {
      return;
    }
    this.activeIndex.update((i) => (i + delta + total) % total);
  }
}
