import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PublicSermonDetail } from '../models/sermons.models';
import { SafeSermonEmbedUrlPipe } from '../pipes/safe-sermon-embed-url.pipe';
import { DEFAULT_SERMON_COVER, isAllowedSermonEmbedUrl } from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-player',
  standalone: true,
  imports: [SafeSermonEmbedUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="player-shell stack">
      @if (canEmbed()) {
        <div class="video-frame-wrapper">
          <iframe
            class="video-iframe"
            [src]="sermon().videoEmbedUrl | safeSermonEmbedUrl"
            [title]="'Reproductor de sermón: ' + sermon().title"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            loading="eager"
            referrerpolicy="strict-origin-when-cross-origin">
          </iframe>
        </div>
      } @else {
        <div class="cover-fallback">
          <img
            class="cover-image"
            [src]="coverUrl()"
            [alt]="sermon().title"
            decoding="async" />
          <div class="cover-overlay">
            <span class="eyebrow cover-eyebrow">
              {{ sermon().scriptureReference || 'Enseñanza Bíblica' }}
            </span>
            <h2 class="cover-title">{{ sermon().title }}</h2>
            @if (sermon().videoUrl) {
              <a
                class="btn btn-gold"
                [href]="sermon().videoUrl"
                target="_blank"
                rel="noopener noreferrer">
                Abrir video externo
              </a>
            }
          </div>
        </div>
      }

      @if (sermon().audioUrl; as audioUrl) {
        <div class="card audio-bar">
          <div class="audio-meta">
            <span class="eyebrow">Versión en audio</span>
            <span class="text-muted">Escucha este sermón en formato solo audio</span>
          </div>
          <audio class="audio-control" controls preload="metadata" [src]="audioUrl">
            Tu navegador no soporta la reproducción de audio integrada.
          </audio>
        </div>
      }
    </div>
  `,
  styles: [`
    .video-frame-wrapper {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
    }

    .video-iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }

    .cover-fallback {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
    }

    .cover-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .cover-overlay {
      position: absolute;
      inset: 0;
      padding: clamp(1.5rem, 4vw, 3rem);
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.88) 0%,
        rgba(var(--scrim-rgb), 0.35) 60%,
        rgba(var(--scrim-rgb), 0.45) 100%
      );
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .cover-eyebrow {
      color: var(--brand-sky);
    }

    .cover-title {
      color: var(--brand-white);
      font-size: clamp(1.35rem, 2.8vw, 2.1rem);
      max-width: 720px;
    }

    .audio-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .audio-meta {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .audio-control {
      flex: 1;
      min-width: 0;
      width: 100%;
      max-width: 520px;
    }
  `]
})
export class SermonPlayerComponent {
  readonly sermon = input.required<PublicSermonDetail>();

  protected readonly canEmbed = computed(() => isAllowedSermonEmbedUrl(this.sermon().videoEmbedUrl));
  protected readonly coverUrl = computed(() => this.sermon().thumbnailUrl || DEFAULT_SERMON_COVER);
}
