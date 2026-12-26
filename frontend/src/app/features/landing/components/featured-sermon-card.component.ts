import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SermonItem } from '../models/landing.models';

const ALLOWED_EMBED_HOSTS = new Set<string>([
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'player.vimeo.com',
  'www.facebook.com',
  'facebook.com'
]);

@Component({
  selector: 'app-featured-sermon-card',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="featured-cinema" [class.is-playing]="playing()">
      @if (playing() && safeAutoplayUrl(); as embedUrl) {
        <div class="cinema-player-stage">
          <iframe
            class="cinema-iframe"
            [src]="embedUrl"
            [title]="'Reproducir sermón: ' + sermon().title"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin">
          </iframe>

          <div class="playing-toolbar">
            @if (sermon().slug) {
              <a class="btn btn-glass-dark btn-sm" [routerLink]="['/sermones', sermon().slug]">
                <span>Ver notas</span>
                <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </a>
            }
            <button type="button" class="btn btn-glass-dark btn-sm" (click)="playing.set(false)">
              Cerrar
            </button>
          </div>
        </div>
      } @else {
        <img
          class="cinema-bg"
          [src]="sermon().imageUrl"
          [alt]="sermon().imageAlt"
          [style.object-position]="sermon().imagePosition ?? 'center center'"
          loading="lazy"
          decoding="async" />
        <div class="cinema-scrim" aria-hidden="true"></div>

        <div class="cinema-overlay">
          @if (canPlayInline()) {
            <button
              type="button"
              class="cinema-play-btn"
              [attr.aria-label]="'Reproducir prédica: ' + sermon().title"
              (click)="playing.set(true)">
              <span class="play-ring" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
              </span>
            </button>
          } @else {
            <a
              class="cinema-play-btn"
              [routerLink]="sermon().slug ? ['/sermones', sermon().slug] : ['/sermones']"
              [attr.aria-label]="'Ver prédica: ' + sermon().title">
              <span class="play-ring" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
              </span>
            </a>
          }

          <footer class="cinema-bottom">
            <div class="cinema-copy">
              <span class="cinema-eyebrow">{{ sermon().seriesTag }}</span>
              <h3 class="cinema-title">
                @if (sermon().slug) {
                  <a class="cinema-title-link" [routerLink]="['/sermones', sermon().slug]">{{ sermon().title }}</a>
                } @else {
                  {{ sermon().title }}
                }
              </h3>
              <p class="cinema-meta">
                <span>{{ sermon().preacher }}</span>
                @if (sermon().scriptureRef) {
                  <span>&middot;</span>
                  <span>{{ sermon().scriptureRef }}</span>
                }
                <span>&middot;</span>
                <span>{{ sermon().dateLabel }}</span>
              </p>
            </div>

            <a class="btn btn-glass-dark" routerLink="/sermones">
              <span>Ver todos los sermones</span>
              <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </a>
          </footer>
        </div>
      }
    </article>
  `,
  styles: [`
    .featured-cinema {
      position: relative;
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
      aspect-ratio: 16 / 9;
      min-height: 440px;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
    }

    .cinema-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .featured-cinema:hover .cinema-bg {
      transform: scale(1.025);
    }

    .cinema-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.88) 0%,
        rgba(var(--scrim-rgb), 0.36) 36%,
        transparent 62%
      );
    }

    .cinema-overlay {
      position: relative;
      z-index: 1;
      height: 100%;
      padding: clamp(1.25rem, 3vw, 2.5rem);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      color: var(--brand-white);
    }

    .cinema-play-btn {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: transparent;
      border: 0;
      padding: 0;
      cursor: pointer;
      text-decoration: none;
      display: inline-grid;
      place-items: center;
    }

    .play-ring {
      width: clamp(68px, 6.2vw, 82px);
      height: clamp(68px, 6.2vw, 82px);
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.94);
      color: var(--brand-navy);
      display: grid;
      place-items: center;
      box-shadow: 0 0 0 10px rgba(255, 255, 255, 0.14), var(--shadow-md);
      transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color var(--transition-fast), box-shadow 240ms ease;
    }

    .play-ring svg {
      width: 30px;
      height: 30px;
      margin-left: 3px;
    }

    .cinema-play-btn:hover .play-ring,
    .cinema-play-btn:focus-visible .play-ring {
      transform: scale(1.08);
      background-color: var(--brand-gold);
      box-shadow: 0 0 0 14px rgba(217, 177, 88, 0.24), var(--shadow-md);
    }

    .cinema-bottom {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-5);
      flex-wrap: wrap;
    }

    .cinema-copy {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      max-width: 680px;
    }

    .cinema-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.78);
    }

    .cinema-title {
      font-size: clamp(1.45rem, 2.8vw, 2.25rem);
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: -0.02em;
      color: var(--brand-white);
    }

    .cinema-title-link {
      color: inherit;
      text-decoration: none;
    }

    .cinema-title-link:hover {
      color: var(--brand-gold);
    }

    .cinema-meta {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.85rem;
      color: rgba(255, 255, 255, 0.76);
    }

    .cinema-player-stage {
      position: relative;
      width: 100%;
      height: 100%;
    }

    .cinema-iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }

    .playing-toolbar {
      position: absolute;
      top: var(--space-4);
      right: var(--space-4);
      z-index: 2;
      display: flex;
      gap: var(--space-2);
    }

    @media (max-width: 768px) {
      .featured-cinema {
        aspect-ratio: auto;
        min-height: 360px;
        border-radius: var(--radius-lg);
      }

      .cinema-scrim {
        background: linear-gradient(
          to top,
          rgba(var(--scrim-rgb), 0.94) 0%,
          rgba(var(--scrim-rgb), 0.62) 52%,
          rgba(var(--scrim-rgb), 0.22) 100%
        );
      }

      .cinema-overlay {
        padding: var(--space-5);
        justify-content: space-between;
        gap: var(--space-5);
      }

      .cinema-play-btn {
        position: relative;
        top: auto;
        left: auto;
        transform: none;
        align-self: center;
        margin: var(--space-5) 0 var(--space-2);
      }

      .play-ring {
        width: 58px;
        height: 58px;
        box-shadow: 0 0 0 8px rgba(255, 255, 255, 0.14), var(--shadow-md);
      }

      .play-ring svg {
        width: 24px;
        height: 24px;
      }

      .cinema-bottom {
        align-items: flex-start;
        gap: var(--space-3);
      }

      .cinema-eyebrow {
        font-size: 0.66rem;
      }

      .cinema-title {
        font-size: 1.28rem;
        line-height: 1.2;
      }

      .cinema-meta {
        font-size: 0.78rem;
      }
    }
  `]
})
export class FeaturedSermonCardComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly sermon = input.required<SermonItem>();
  protected readonly playing = signal(false);

  protected readonly canPlayInline = computed(() => Boolean(this.buildSafeEmbedUrl(this.sermon().videoEmbedUrl)));

  protected readonly safeAutoplayUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.buildSafeEmbedUrl(this.sermon().videoEmbedUrl);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  private buildSafeEmbedUrl(rawUrl: string | null | undefined): string | null {
    if (!rawUrl) {
      return null;
    }

    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' || !ALLOWED_EMBED_HOSTS.has(parsed.hostname.toLowerCase())) {
        return null;
      }
      parsed.searchParams.set('autoplay', '1');
      return parsed.toString();
    } catch {
      return null;
    }
  }
}
